shader_type spatial;
render_mode unshaded, cull_disabled;
#include "suelo.gdshaderinc"
uniform sampler2D suelo : source_color, filter_linear, repeat_disable;
void fragment() {
	ALBEDO = paisaje(texture(suelo,UV).rgb, UV);
}
