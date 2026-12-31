const elevationGrid=new Uint16Array(Uint8Array.from(atob('INLINE(cities.dem)'),c=>c.charCodeAt(0)).buffer);
function terrainHeight(id,i,j){
  const u=200-Math.abs(((100+5*i)%400+400)%400-200);
  const v=200-Math.abs(((100+5*j)%400+400)%400-200);
  const x=Math.min(199,u|0),y=Math.min(199,v|0),a=u-x,b=v-y;
  const n=id*40401+y*201+x,m=elevationGrid;
  return (1-b)*(m[n]*(1-a)+m[n+1]*a)+b*(m[n+201]*(1-a)+m[n+202]*a);
}
