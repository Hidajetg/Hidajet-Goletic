import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../lib/supabase-admin";
import {FUEL_TYPES,fuelUnit,type FuelType} from "../../lib/vehicle-fuel-labels";
export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const norm=(s:unknown)=>String(s||"").trim().replace(/\s+/g," ").toLocaleLowerCase("de-AT");
export async function GET(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user)return json({error:"login"},401);
 const [cars,config,active]=await Promise.all([db.from("cars").select("*").order("name"),db.from("vehicle_fuel_config").select("car_id,fuels"),db.from("car_assignments").select("*, cars(*)").eq("is_active",true).order("check_in_at",{ascending:false}).limit(1000)]);
 if(cars.error||config.error||active.error||active.data?.length===1000)return json({error:"load"},500);
 const assignments=active.data||[],mine=assignments.filter(a=>norm(a.worker_name)===norm(user.name)),own=new Set(mine.map(a=>String(a.car_id))),taken=new Set(assignments.map(a=>String(a.car_id)));
 const all=(cars.data||[]).map(c=>({...c,fuels:config.data?.find(f=>String(f.car_id)===String(c.id))?.fuels||[]}));
 const garage=req.nextUrl.searchParams.get("garage")==="1";
 let history:any[]=[];if(garage&&user.isAdmin){const res=await db.from("car_assignments").select("*, cars(*)").order("check_in_at",{ascending:false}).limit(200);if(res.error)return json({error:"load"},500);history=res.data||[];}
 return json({isAdmin:user.isAdmin,workerName:user.name,cars:all.filter(c=>user.isAdmin||own.has(String(c.id))||(garage&&!taken.has(String(c.id)))),...(garage?{activeAssignments:user.isAdmin?assignments:mine,...(user.isAdmin?{history}:{})}: {})});
}
const validFuel=(x:unknown):x is FuelType=>typeof x==="string"&&FUEL_TYPES.includes(x as FuelType);
const decimal=(x:unknown,places:number,max:number,allowZero=false)=>{if(typeof x!=="string"||!new RegExp("^\\d{1,5}(?:[.,]\\d{1,"+places+"})?$").test(x))return null;const n=Number(x.replace(",","."));return Number.isFinite(n)&&n<=max&&(allowZero?n>=0:n>0)?n:null;};
export async function POST(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user)return json({error:"login"},401);
 if(req.headers.get("origin")!==req.nextUrl.origin)return json({error:"forbidden"},403);
 let body;try{body=await req.json();}catch{return json({error:"invalid"},400);}
 if(body?.action==="return"){
  const id=Number(body.assignmentId);if(!Number.isSafeInteger(id)||id<=0)return json({error:"invalid"},400);
  const {data:assignment,error}=await db.from("car_assignments").select("id,worker_name,is_active").eq("id",id).maybeSingle();
  if(error||!assignment||!assignment.is_active||(!user.isAdmin&&norm(assignment.worker_name)!==norm(user.name)))return json({error:"forbidden"},403);
  const res=await db.from("car_assignments").update({check_out_at:new Date().toISOString(),is_active:false}).eq("id",id).eq("is_active",true);
  return res.error?json({error:"save"},500):json({ok:true});
 }
 const carId=Number(body?.carId);if(!Number.isSafeInteger(carId)||carId<=0)return json({error:"invalid"},400);
 const {data:car,error:carError}=await db.from("cars").select("id,name,plate").eq("id",carId).maybeSingle();
 if(carError||!car)return json({error:"invalid"},400);
 if(body.action==="take"){
  const {data:active,error}=await db.from("car_assignments").select("car_id,worker_name").eq("is_active",true).limit(1000);
  if(error||active?.length===1000)return json({error:"load"},503);
  if(active?.some(a=>norm(a.worker_name)===norm(user.name)))return json({error:"alreadyHaveCar"},409);
  if(active?.some(a=>Number(a.car_id)===carId))return json({error:"alreadyTaken"},409);
  const now=new Date(),date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
  const res=await db.from("car_assignments").insert({car_id:carId,worker_name:user.name,assignment_date:date,check_in_at:now.toISOString(),is_active:true});
  if(res.error?.code==="23505")return json({error:"alreadyTaken"},409);
  return res.error?json({error:"save"},500):json({ok:true});
 }
 if(body.action==="config"){
  if(!user.isAdmin)return json({error:"forbidden"},403);
  const fuels:unknown[]=Array.isArray(body.fuels)?[...new Set<unknown>(body.fuels)]:[];
  if(!fuels.length||fuels.length>4||!fuels.every(validFuel))return json({error:"invalid"},400);
  const {error}=await db.from("vehicle_fuel_config").upsert({car_id:carId,fuels,updated_by:Number(user.id),updated_at:new Date().toISOString()});
  return error?json({error:"save"},500):json({ok:true});
 }
 if(body.action!=="entry"||!validFuel(body.fuel)||typeof body.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.id))return json({error:"invalid"},400);
 if(!user.isAdmin){
 const {data:assign,error}=await db.from("car_assignments").select("worker_name").eq("car_id",carId).eq("is_active",true).limit(1000);
 if(error||!assign?.some(a=>norm(a.worker_name)===norm(user.name)))return json({error:"forbidden"},403);
 }
 const odometer=Number(body.odometer);
 if(typeof body.odometer!=="string"||!/^\d{1,7}$/.test(body.odometer)||!Number.isInteger(odometer)||odometer<0||odometer>3000000)return json({error:"invalid"},400);
 const quantity=decimal(body.quantity,3,1000),amount=decimal(body.amount,2,10000,true);
 if(quantity===null||amount===null)return json({error:"invalid"},400);
 const {data:cfg,error:cfgError}=await db.from("vehicle_fuel_config").select("fuels").eq("car_id",carId).maybeSingle();
 if(cfgError||!cfg?.fuels?.includes(body.fuel))return json({error:"invalid"},400);
 const row={id:body.id,car_id:carId,car_name:car.name,plate:car.plate,worker_id:Number(user.id),worker_name:user.name,fuel:body.fuel,quantity,unit:fuelUnit(body.fuel),amount,odometer_km:odometer,full_tank:body.fullTank===true};
 const {error}=await db.from("vehicle_fuel_entries").insert(row);
 if(error?.code==="23505"){
  const {data:old}=await db.from("vehicle_fuel_entries").select("car_id,worker_id,fuel,quantity,amount,odometer_km,full_tank").eq("id",body.id).maybeSingle();
  if(old&&Number(old.worker_id)===Number(user.id)&&Number(old.car_id)===carId&&old.fuel===body.fuel&&Number(old.quantity)===quantity&&Number(old.amount)===amount&&Number(old.odometer_km)===odometer&&old.full_tank===(body.fullTank===true))return json({ok:true});
 }
 return error?json({error:"save"},500):json({ok:true});
}
