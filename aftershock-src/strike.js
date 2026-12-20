// Immutable room edits. Authoritative hit points and directions are sent
// once. A late joiner gets these records from Spawn in the same room.
export const schema={
 v:"u8",owner:"u32",tick:"u32",issued:"u32",seed:"u32",tool:"u8",mat:"u8",alt:"bool",
 x:"f32",y:"f32",z:"f32",dx:"f32",dy:"f32",dz:"f32",ox:"f32",oy:"f32",oz:"f32"
};
