import {z} from "zod"

export const customerSchema = z.object({
    name:z.string().trim().min(1 , "el nombre debe tener al menos un caracter"),
    phone:z.string().trim().min(7, "el telefono debe tener como minimo 7 caracteres"),
})

export const customerSearchSchema = z.string();


export type CustomerInput = z.infer<typeof customerSchema>