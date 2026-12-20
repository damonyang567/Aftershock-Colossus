// Shared edges of the forward laminate, lower gasket and tinted brow.
// Both the glass and the opaque trim rake to port as they rise.
export function windscreen(j,h){
 return [j*2.625-.106*(h-.72),29+h,-143+.125*j*j-.229*(h-.72)];
}
