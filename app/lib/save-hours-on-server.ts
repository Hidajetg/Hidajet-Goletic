export async function saveHoursOnServer(row: unknown): Promise<{data: {id:number} | null; error: {message:string} | null}> {
  try {
    const response = await fetch("/api/work-hours", {method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(row)});
    const result = await response.json();
    if (!response.ok) return {data:null,error:{message:String(result.error || "SAVE_FAILED")}};
    return {data:result.data,error:null};
  } catch {
    return {data:null,error:{message:"SAVE_FAILED"}};
  }
}
