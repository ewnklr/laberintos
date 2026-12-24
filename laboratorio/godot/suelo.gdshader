shader_type spatial;
render_mode unshaded, cull_disabled;
#include "suelo.gdshaderinc"
uniform sampler2D suelo : source_color, filter_linear, repeat_disable;
void fragment() {
	// A 22° una fila cubre 2,67 texeles. Integrar sólo el eje comprimido
	// evita el parpadeo de piedras y surcos sin perder definición lateral.
	vec2 paso = dFdy(UV) / 3.0;
	vec3 base = texture(suelo, UV).rgb * 0.54;
	base += (texture(suelo, UV - paso).rgb + texture(suelo, UV + paso).rgb) * 0.23;
	vec3 suelo_lit = paisaje(base, UV);
	// Filete sobre el canto del tablero. La superficie fuera de la malla
	// es transparente y deja ver la mesa del visor.
	vec2 d = min(UV, 1.0 - UV) * 1600.0;
	float borde = min(d.x,d.y);
	float hilo = smoothstep(0.0, 1.25, borde) * (1.0 - smoothstep(2.2, 3.4, borde));
	vec3 canto = mix(vec3(.12,.08,.04), vec3(.90,.72,.37), hilo);
	ALBEDO = mix(canto, suelo_lit, smoothstep(3.5,7.0,borde));
}
