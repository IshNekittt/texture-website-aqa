import { test as base } from "@playwright/test";
import CategoriesApi from "../api/CategoriesApi";
import { Collection, MongoClient, ObjectId } from "mongodb";
import { Category } from "../schemas/category.schema";

type DBCategory = Omit<Category, "_id"> & { _id: ObjectId };

export const test = base.extend<{
  categoriesRequest: CategoriesApi;
  dbCollection: Collection<DBCategory>;
}>({
  categoriesRequest: async ({ request }, use) => {
    const categoriesApiInstance = new CategoriesApi(request);
    await use(categoriesApiInstance);
  },
  dbCollection: async ({}, use) => {
    const uri = process.env.MONGO_CONNECTION_STRING;
    if (!uri) throw new Error("MONGO_CONNECTION_STRING is not set in .env");

    const mongoClient = new MongoClient(uri);
    mongoClient.connect();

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
});

export { expect } from "@playwright/test";
