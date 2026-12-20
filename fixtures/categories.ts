import { test as base, expect } from "@playwright/test";
import CategoriesApi from "../api/CategoriesApi";
import { Collection, MongoClient, ObjectId } from "mongodb";
import { Category, SingleCategorySchema } from "../schemas/category.schema";
import { randomUUID } from "node:crypto";

type DBCategory = Omit<Category, "_id"> & { _id: ObjectId };

export const test = base.extend<{
  categoriesRequest: CategoriesApi;
  dbCollection: Collection<DBCategory>;
  createdCategory: Category;
}>({
  categoriesRequest: async ({ request }, use) => {
    const categoriesApiInstance = new CategoriesApi(request);
    await use(categoriesApiInstance);
  },
  dbCollection: async ({}, use) => {
    const uri = process.env.MONGO_CONNECTION_STRING;
    if (!uri) throw new Error("MONGO_CONNECTION_STRING is not set in .env");

    const mongoClient = new MongoClient(uri);
    await mongoClient.connect();

    try {
      await use(
        mongoClient
          .db("Texture-project-db")
          .collection<DBCategory>("texture-categories"),
      );
    } finally {
      await mongoClient.close();
    }
  },
  createdCategory: async ({ categoriesRequest }, use) => {
    let testCategoryId;
    const newVal = `[AQA] Test ${randomUUID().slice(0, 8)}`;
    try {
      const createdCat = await categoriesRequest.create(
        newVal,
        process.env.API_SECRET_KEY,
      );
      expect(createdCat.status()).toBe(201);
      const parseRes = SingleCategorySchema.parse(await createdCat.json());
      expect(parseRes.message).toBe("Successfully created a category!");
      expect(parseRes.data.categoryName).toBe(newVal);
      testCategoryId = parseRes.data._id;
      await use(parseRes.data);
    } finally {
      if (testCategoryId) {
        const delRes = await categoriesRequest.delete(
          testCategoryId,
          process.env.API_SECRET_KEY,
        );
        expect(delRes.status()).toBe(204);
      }
    }
  },
});

export { expect } from "@playwright/test";
