import {z} from "zod"

export const customerSchema = z.object({
    name:z.string().trim().min(1 , "el nombre debe tener al menos un caracter"),
    phone:z.string().trim().min(7, "el telefono debe tener como minimo 7 caracteres"),
})

export const customerSearchSchema = z.string();

export const updateCustomerSchema = z.object({
    name:z.string().trim().min(1, "el nombre debe tener al menos un caracter"),
    phone:z.string().trim().min(7, "el telefono debe tener como minimo 7 caracteres"),
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "ID de cliente inválido")
})

export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;

export type CustomerInput = z.infer<typeof customerSchema>