import { z } from 'zod';
export declare const listQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    pageSize: z.ZodDefault<z.ZodNumber>;
    sort: z.ZodOptional<z.ZodString>;
    order: z.ZodDefault<z.ZodEnum<["asc", "desc"]>>;
    q: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    page: number;
    pageSize: number;
    order: "asc" | "desc";
    sort?: string | undefined;
    q?: string | undefined;
}, {
    sort?: string | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
    order?: "asc" | "desc" | undefined;
    q?: string | undefined;
}>;
export type ListQuery = z.infer<typeof listQuerySchema>;
export declare function parseSort(sort: string | undefined, allowed: string[], defaultField: string): {
    field: string;
    order: 'asc' | 'desc';
};
//# sourceMappingURL=pagination.d.ts.map