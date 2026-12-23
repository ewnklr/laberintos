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
	ALBEDO = paisaje(base, UV);
}
