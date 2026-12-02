// Solar approximation: NOAA General Solar Position Calculations.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export const CAMPUS_ZONE='America/New_York';
const formatter=new Intl.DateTimeFormat('en-US',{timeZone:CAMPUS_ZONE,hour:'numeric',minute:'2-digit'});
export function campusTime(date=new Date()) {
  const year=date.getUTCFullYear(),start=Date.UTC(year,0,1);
  const day=Math.floor((Date.UTC(year,date.getUTCMonth(),date.getUTCDate())-start)/86400000)+1;
  const hour=date.getUTCHours()+date.getUTCMinutes()/60+date.getUTCSeconds()/3600;
  const days=(Date.UTC(year+1,0,1)-start)/86400000;
  const g=2*Math.PI/days*(day-1+(hour-12)/24);
  const equation=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const declination=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const lat=42.274*Math.PI/180;
  const solarMinutes=((hour*60+equation+4*-71.808)%1440+1440)%1440;
  const angle=(solarMinutes/4-180)*Math.PI/180;
  const east=-Math.cos(declination)*Math.sin(angle);
  const up=Math.sin(lat)*Math.sin(declination)+Math.cos(lat)*Math.cos(declination)*Math.cos(angle);
  const north=Math.cos(lat)*Math.sin(declination)-Math.sin(lat)*Math.cos(declination)*Math.cos(angle);
  return {label:formatter.format(date),iso:date.toISOString(),altitude:Math.asin(up),direction:[east,up,-north]};
}
