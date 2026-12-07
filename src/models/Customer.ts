import { Schema, type Document, type Model, model, models } from "mongoose";


export interface Customer extends Document {
name : string,
phone: string,
normalizedPhone:string,
demoSessionId?:string,
createdAt:Date,
updatedAt:Date
    
}


const CustomerSchema = new Schema<Customer>({
  name:{type:String,required:true,trim:true},
  phone:{type:String,required:true,trim:true},
  normalizedPhone:{type:String,required:true,trim:true},
  demoSessionId:{type:String,required:false},
},{
    timestamps:true
})

CustomerSchema.index({normalizedPhone:1})

export const customer: Model<Customer> =
  (models.Customer as Model<Customer>) ||
  model<Customer>("Customer", CustomerSchema);