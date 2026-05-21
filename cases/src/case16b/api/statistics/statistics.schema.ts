import { z } from "zod";

//const isStringDate = (value: string) => !isNaN(new Date(value).getTime());

export const statisticsSchema = z.object({
  query: z.object({
    startDate: z
      .string()
    //.refine(isStringDate, "startDate must be a valid string date.")
    ,
    endDate: z
      .string()
    //.refine(isStringDate, "endDate must be a valid string date.")
    ,
  }),
});


// export const parsePositiveNumber = (value: any, defaultValue: number): number => {
//   const num = Number(value);
//   return !isNaN(num) && num > 0 ? num : defaultValue;
// };

export const pagerPlanSchema = z.object({
  query: z.object({
    page: z.coerce
      .number()
      .positive("page must be a positive value")
      .optional(),
    perPage: z.coerce
      .number()
      .positive("perPage must be a positive value")
      .optional(),
  }),
});