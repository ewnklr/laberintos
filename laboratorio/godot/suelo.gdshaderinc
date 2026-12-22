// Muestreo del suelo en coordenadas de mundo, incluso al girar la vista.
uniform sampler2D sombra : source_color, filter_linear, repeat_disable;
uniform bool sombras = true;
uniform bool cuadricula = false;
uniform float reloj = 0.0;

vec3 paisaje(vec3 base, vec2 uv) {
	vec2 pos = uv * 1600.0;
	// Reflejos locales. El borde y los apoyos permanecen registrados.
	if (base.b > base.r + 0.105 && base.g > base.r + 0.075) {
		float onda = sin(pos.y * 0.37 - reloj * 1.9 + sin(pos.x * 0.12 + reloj * 0.47));
		float destello = max(0.0, sin(pos.x * 0.077 - pos.y * 0.15 + reloj * 1.16));
		base *= 0.98 + 0.064 * onda;
		base += vec3(0.20, 0.32, 0.37) * pow(max(0.0, onda * destello), 7.0);
	}
	if (sombras) {
		vec4 oscura = texture(sombra, uv);
		base = mix(base, oscura.rgb, oscura.a);
	}
	if (cuadricula) {
		vec2 d = abs(fract(pos / 32.0 + 0.5) - 0.5) * 32.0;
		d /= max(fwidth(pos), vec2(1.0));
		float borde = min(d.x,d.y);
		base = mix(base,vec3(0.05,0.055,0.015),0.45 * (1.0-smoothstep(0.6,1.45,borde)));
		base = mix(base,vec3(1.0,0.92,0.63),0.86 * (1.0-smoothstep(0.42,0.85,borde)));
	}
	return base;
}
