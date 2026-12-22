shader_type canvas_item;
render_mode unshaded;
#include "suelo.gdshaderinc"

void fragment() {
	COLOR = vec4(paisaje(texture(TEXTURE,UV).rgb, UV),1.0);
}
