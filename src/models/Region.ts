import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const regionSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    /** Short code used as the ID-number prefix, e.g. "CN1". */
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export type Region = InferSchemaType<typeof regionSchema>;

export const RegionModel: Model<Region> =
  (models.Region as Model<Region>) ?? model<Region>("Region", regionSchema);
