// This request only lives on the player's private gift record.
// Spawn forwards the body to the newsletter, never to other players.
export const schema={wire:"text",done:"bool",error:"text",status:"u16",ok:"bool",accepted:"bool",test:"bool"};
export const job={request:{
 url:"https://somethingbig.ai/subscribe/aftershock",method:"POST",
 headers:{"Content-Type":"application/json"},body:{
  test:true,email:"{wire}",consent:"something-big-newsletter-v1",
  utm_source:"spawn",utm_medium:"game",utm_campaign:"aftershock",utm_content:"nuke_launcher"
 }
}};
