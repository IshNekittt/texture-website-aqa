import {
  MultipleCategorySchema,
  SingleCategorySchema,
} from "./../../schemas/category.schema";
import { test, expect } from "../../fixtures/categories";
import { ObjectId } from "mongodb";

test("Single category receive", async ({ categoriesRequest }) => {
  const categoryId = "690b2b0ef88b1ba42d4e22ba";

  const res = await categoriesRequest.getById(categoryId);
  expect(res.status()).toBe(200);

  const parseRes = SingleCategorySchema.parse(await res.json());
  expect(parseRes.message).toBe(
    `Successfully found category with id ${categoryId}!`,
  );
  expect(parseRes.data.categoryName).toBe("fabric");
});

test("Multiple categories receive", async ({ categoriesRequest }) => {
  const res = await categoriesRequest.getAll();
  expect(res.status()).toBe(200);
  const parseRes = MultipleCategorySchema.parse(await res.json());
  expect(parseRes.data.length).toBeGreaterThan(0);
  expect(parseRes.message).toBe("Successfully found categories!");
});

test("Add category", async ({ categoriesRequest, dbCollection }) => {
  const testCategory = `Ceramic ${Date.now()}`;
  let testCategoryId;
  try {
    const res = await categoriesRequest.create(
      testCategory,
      process.env.API_SECRET_KEY,
    );
    expect(res.status()).toBe(201);
    const parseRes = SingleCategorySchema.parse(await res.json());
    testCategoryId = parseRes.data._id;
    expect(parseRes.message).toBe("Successfully created a category!");
    expect(parseRes.data.categoryName).toBe(testCategory);

    const neededCategory = await dbCollection.findOne({
      _id: new ObjectId(parseRes.data._id),
    });
    expect(neededCategory).not.toBeNull();
    expect(neededCategory?.categoryName).toBe(testCategory);
  } finally {
    if (testCategoryId) {
      const delRes = await categoriesRequest.delete(
        testCategoryId,
        process.env.API_SECRET_KEY,
      );
      expect(delRes.status()).toBe(204);
    }
  }
});
