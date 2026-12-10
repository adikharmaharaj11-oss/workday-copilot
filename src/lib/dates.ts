import { format } from "date-fns";

/** Local calendar date as YYYY-MM-DD. Call only in the browser (effects, handlers, hydrated render). */
export const todayIso = () => format(new Date(), "yyyy-MM-dd");
export const todayLong = () => format(new Date(), "EEEE, d MMMM yyyy");
