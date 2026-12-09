export function errorHandler(error,req,res,next){
 let statusCode=error.statusCode||500;
 if(error.name==="VersionError") statusCode=409;
 if(error.code===11000) statusCode=409;
 if(statusCode>=500) console.error(error);
 res.status(statusCode).json({
  success:false,
  message:statusCode>=500&&process.env.NODE_ENV==="production"?"Internal server error":error.message||"Something went wrong"
 });
}
