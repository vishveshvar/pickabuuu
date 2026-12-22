import { z } from "zod";

const updateSchema = z.object({
  event_name: z.string().max(100).nullish(),
  testimonial_text: z.string().nullish(),
});

const reqBody = {
  credit_awarded: true,
  testimonial_text: "Hello World",
};

const parsed = updateSchema.safeParse(reqBody);
console.log("Success:", parsed.success);
if (parsed.success) {
  console.log("Data:", parsed.data);
} else {
  console.log("Error:", parsed.error.errors);
}
