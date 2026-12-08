import { Schema, type Document, type Model, model, models } from "mongoose";


export interface customer extends Document {
name : string,
phone: string,
normalizedPhone:string,
demoSessionId?:string,
createdAt:Date,
updatedAt:Date
    
}


const CustomerSchema = new Schema<customer>({
  name:{type:String,required:true,trim:true},
  phone:{type:String,required:true,trim:true},
  normalizedPhone:{type:String,required:true,trim:true},
  demoSessionId:{type:String,required:false},
},{
    timestamps:true
})

CustomerSchema.index({normalizedPhone:1})

export const Customer: Model<customer> =
  (models.Customer as Model<customer>) ||
  model<customer>("Customer", CustomerSchema);