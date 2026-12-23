shader_type spatial;
render_mode unshaded, cull_disabled;

// COLOR_0 guarda el pigmento en lineal. NORMAL está en espacio de vista.
// Los ejes son derecha de pantalla, frente sobre el suelo y vertical del mundo.
uniform vec3 sol;
void fragment() {
	vec3 arriba = VIEW_MATRIX[1].xyz;
	vec3 derecha = vec3(1.0, 0.0, 0.0);
	vec3 frente = cross(derecha, arriba);
	vec3 fuente = normalize(derecha * sol.x + frente * sol.y + arriba * sol.z);
	vec3 n = normalize(NORMAL);
	float luz = 0.465 + 0.545 * max(0.0, dot(n, fuente)) + 0.042 * max(0.0, dot(n, arriba));
	vec3 c = COLOR.rgb * pow(luz, 2.2);
	if (OUTPUT_IS_SRGB) {
		c = mix(12.92 * c, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(vec3(0.0031308), c));
	}
	ALBEDO = c;
}
