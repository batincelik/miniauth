import { z } from 'zod';
export declare const paginationQuerySchema: z.ZodObject<{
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
    page?: number | undefined;
    pageSize?: number | undefined;
    sort?: string | undefined;
    order?: "asc" | "desc" | undefined;
    q?: string | undefined;
}>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export interface PaginatedResult<T> {
    items: T[];
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
}
export declare function buildPaginationMeta(total: number, page: number, pageSize: number): Pick<PaginatedResult<unknown>, 'page' | 'pageSize' | 'total' | 'totalPages'>;
//# sourceMappingURL=pagination.d.ts.map