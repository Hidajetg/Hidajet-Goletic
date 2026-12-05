import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../lib/supabase-admin";
import {FUEL_TYPES,fuelUnit,type FuelType} from "../../lib/vehicle-fuel-labels";
export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(){
 const user=await getVerifiedAppUser();if(!user)return json({error:"login"},401);
 const [cars,config]=await Promise.all([db.from("cars").select("id,name,plate").order("name"),db.from("vehicle_fuel_config").select("car_id,fuels")]);
 if(cars.error||config.error)return json({error:"load"},500);
 return json({isAdmin:user.isAdmin,cars:(cars.data||[]).map(c=>({...c,fuels:config.data?.find(f=>f.car_id===c.id)?.fuels||[]}))});
}
const validFuel=(x:unknown):x is FuelType=>typeof x==="string"&&FUEL_TYPES.includes(x as FuelType);
const decimal=(x:unknown,places:number,max:number,allowZero=false)=>{if(typeof x!=="string"||!new RegExp("^\\d{1,5}(?:[.,]\\d{1,"+places+"})?$").test(x))return null;const n=Number(x.replace(",","."));return Number.isFinite(n)&&n<=max&&(allowZero?n>=0:n>0)?n:null;};
export async function POST(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user)return json({error:"login"},401);
 if(req.headers.get("origin")!==req.nextUrl.origin)return json({error:"forbidden"},403);
 let body;try{body=await req.json();}catch{return json({error:"invalid"},400);}
 const carId=Number(body?.carId);if(!Number.isSafeInteger(carId)||carId<=0)return json({error:"invalid"},400);
 const {data:car,error:carError}=await db.from("cars").select("id,name,plate").eq("id",carId).maybeSingle();
 if(carError||!car)return json({error:"invalid"},400);
 if(body.action==="config"){
  if(!user.isAdmin)return json({error:"forbidden"},403);
  const fuels:unknown[]=Array.isArray(body.fuels)?[...new Set<unknown>(body.fuels)]:[];
  if(!fuels.length||fuels.length>4||!fuels.every(validFuel))return json({error:"invalid"},400);
  const {error}=await db.from("vehicle_fuel_config").upsert({car_id:carId,fuels,updated_by:Number(user.id),updated_at:new Date().toISOString()});
  return error?json({error:"save"},500):json({ok:true});
 }
 if(body.action!=="entry"||!validFuel(body.fuel)||typeof body.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.id))return json({error:"invalid"},400);
 const quantity=decimal(body.quantity,3,1000),amount=decimal(body.amount,2,10000,true);
 if(quantity===null||amount===null)return json({error:"invalid"},400);
 const {data:cfg,error:cfgError}=await db.from("vehicle_fuel_config").select("fuels").eq("car_id",carId).maybeSingle();
 if(cfgError||!cfg?.fuels?.includes(body.fuel))return json({error:"invalid"},400);
 const row={id:body.id,car_id:carId,car_name:car.name,plate:car.plate,worker_id:Number(user.id),worker_name:user.name,fuel:body.fuel,quantity,unit:fuelUnit(body.fuel),amount};
 const {error}=await db.from("vehicle_fuel_entries").insert(row);
 if(error?.code==="23505"){
  const {data:old}=await db.from("vehicle_fuel_entries").select("car_id,worker_id,fuel,quantity,amount").eq("id",body.id).maybeSingle();
  if(old&&Number(old.worker_id)===Number(user.id)&&Number(old.car_id)===carId&&old.fuel===body.fuel&&Number(old.quantity)===quantity&&Number(old.amount)===amount)return json({ok:true});
 }
 return error?json({error:"save"},500):json({ok:true});
}
