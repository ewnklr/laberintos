shader_type spatial;
render_mode unshaded, cull_disabled;

// El GLB almacena COLOR_0 lineal. Compatibility escribe a un destino sRGB.
void fragment() {
	vec3 c = COLOR.rgb;
	if (OUTPUT_IS_SRGB) {
		c = mix(12.92 * c, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(vec3(0.0031308), c));
	}
	ALBEDO = c;
}
