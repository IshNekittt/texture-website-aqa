import {
  MultipleCategorySchema,
  SingleCategorySchema,
} from "./../../schemas/category.schema";
import { test, expect } from "../../fixtures/categories";
import { ObjectId } from "mongodb";
import { HttpErrorResponseSchema } from "../../schemas/base.schema";
import { randomUUID } from "node:crypto";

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

test("Add category short", async ({ createdCategory, dbCollection }) => {
  const neededCategory = await dbCollection.findOne({
    _id: new ObjectId(createdCategory._id),
  });
  expect(neededCategory).not.toBeNull();
  expect(neededCategory?.categoryName).toBe(createdCategory.categoryName);

  expect(createdCategory._id.trim().length).toBeGreaterThan(0);
  expect(createdCategory.categoryName.trim().length).toBeGreaterThan(0);
});

test("Patch category", async ({
  createdCategory,
  categoriesRequest,
  dbCollection,
}) => {
  const newVal = `[AQA] Test ${randomUUID().slice(0, 8)}_upd`;
  const res = await categoriesRequest.update(
    createdCategory._id,
    newVal,
    process.env.API_SECRET_KEY,
  );
  expect(res.status()).toBe(200);
  const parseRes = SingleCategorySchema.parse(await res.json());
  expect(parseRes.message).toBe("Successfully updated a category!");
  expect(parseRes.data.categoryName).toBe(newVal);
  const dbRes = await dbCollection.findOne({
    _id: new ObjectId(createdCategory._id),
  });
  expect(dbRes).not.toBeNull();
  expect(dbRes?.categoryName).toBe(newVal);
});

test("Delete category", async ({ categoriesRequest, dbCollection }) => {
  const catVal = `[AQA] Delete test ${randomUUID().slice(0, 8)}`;
  let isDeleted = false;
  const res = await categoriesRequest.create(
    catVal,
    process.env.API_SECRET_KEY,
  );
  expect(res.status()).toBe(201);
  const parseRes = SingleCategorySchema.parse(await res.json());

  try {
    const delRes = await categoriesRequest.delete(
      parseRes.data._id,
      process.env.API_SECRET_KEY,
    );

    expect(delRes.status()).toBe(204);
    expect(await delRes.text()).toBe("");

    const checkRes = await categoriesRequest.getById(parseRes.data._id);
    expect(checkRes.status()).toBe(404);
    const parseCheckRes = HttpErrorResponseSchema.parse(await checkRes.json());
    expect(parseCheckRes.message).toBe(`NotFoundError`);
    expect(parseCheckRes.data).toBe(
      `Category with id ${parseRes.data._id} not found`,
    );

    const dbRes = await dbCollection.findOne({
      _id: new ObjectId(parseRes.data._id),
    });
    expect(dbRes).toBeNull();
    isDeleted = true;
  } finally {
    if (!isDeleted) {
      await categoriesRequest.delete(
        parseRes.data._id,
        process.env.API_SECRET_KEY,
      );
    }
  }
});
