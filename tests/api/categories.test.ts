import {
  MultipleCategorySchema,
  SingleCategorySchema,
} from "./../../schemas/category.schema";
import { test, expect } from "../../fixtures/categories";
import { ObjectId } from "mongodb";
import {
  ConflictErrorResponseSchema,
  HttpErrorResponseSchema,
  ValidationErrorResponseSchema,
} from "../../schemas/base.schema";
import { randomUUID } from "node:crypto";
import { APIResponse } from "@playwright/test";

test("Single category receive", async ({
  categoriesRequest,
  createdCategory,
}) => {
  const res = await categoriesRequest.getById(createdCategory._id);
  expect(res.status()).toBe(200);

  const parseRes = SingleCategorySchema.parse(await res.json());
  expect(parseRes.message).toBe(
    `Successfully found category with id ${createdCategory._id}!`,
  );
  expect(parseRes.data.categoryName).toBe(createdCategory.categoryName);
});

test("Multiple categories receive", async ({ categoriesRequest }) => {
  const res = await categoriesRequest.getAll();
  expect(res.status()).toBe(200);
  const parseRes = MultipleCategorySchema.parse(await res.json());
  expect(parseRes.data.length).toBeGreaterThan(0);
  expect(parseRes.message).toBe("Successfully found categories!");
});

test("Add category", async ({ categoriesRequest, dbCollection }) => {
  const testCategory = `Ceramic ${randomUUID().slice(0, 8)}`;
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

const invalidKeys = [
  { label: "Empty key", apiKey: undefined },
  { label: "Invalid key", apiKey: "invalid key" },
];

const parseHttpErrorResponse = async (
  res: APIResponse,
  status: number,
  message: string,
) => {
  expect(res.status()).toBe(status);
  const parsed = HttpErrorResponseSchema.parse(await res.json());
  expect(parsed.status).toBe(status);
  expect(parsed.data).toBe(message);
};

for (const apiKeyObj of invalidKeys) {
  test(`${apiKeyObj.label} POST test`, async ({
    categoriesRequest,
    dbCollection,
  }) => {
    const newVal = `[AQA] Unauthorized ${randomUUID().slice(0, 8)}`;

    const res = await categoriesRequest.create(newVal, apiKeyObj.apiKey);
    await parseHttpErrorResponse(
      res,
      401,
      "Unauthorized: Missing or invalid API key",
    );

    const dbRes = await dbCollection.findOne({ categoryName: newVal });
    expect(dbRes).toBeNull();
  });

  test(`${apiKeyObj.label} PATCH test`, async ({
    createdCategory,
    categoriesRequest,
    dbCollection,
  }) => {
    const newVal = `[AQA] Unauthorized ${randomUUID().slice(0, 8)}`;

    const res = await categoriesRequest.update(
      createdCategory._id,
      newVal,
      apiKeyObj.apiKey,
    );
    await parseHttpErrorResponse(
      res,
      401,
      "Unauthorized: Missing or invalid API key",
    );

    const dbRes = await dbCollection.findOne({ categoryName: newVal });
    expect(dbRes).toBeNull();
  });

  test(`${apiKeyObj.label} DELETE test`, async ({
    createdCategory,
    categoriesRequest,
    dbCollection,
  }) => {
    const res = await categoriesRequest.delete(
      createdCategory._id,
      apiKeyObj.apiKey,
    );
    await parseHttpErrorResponse(
      res,
      401,
      "Unauthorized: Missing or invalid API key",
    );

    const dbRes = await dbCollection.findOne({
      categoryName: createdCategory.categoryName,
    });
    expect(dbRes).not.toBeNull();
  });
}

const negativeGetTests = [
  {
    label: "Invalid category ID test",
    id: "invalid-id",
    statusCode: 400,
    message: "Invalid ID format for categoryId. Must be of type ObjectId.",
  },
  {
    label: "Broken category ID test",
    id: new ObjectId().toString(),
    statusCode: 404,
    get message() {
      return `Category with id ${this.id} not found`;
    },
  },
];

for (const testInfo of negativeGetTests) {
  test(testInfo.label, async ({ categoriesRequest }) => {
    const res = await categoriesRequest.getById(testInfo.id);
    await parseHttpErrorResponse(res, testInfo.statusCode, testInfo.message);
  });
}

test("Empty body POST test", async ({ categoriesRequest }) => {
  const res = await categoriesRequest.create("", process.env.API_SECRET_KEY);
  expect(res.status()).toBe(400);

  const parseRes = ValidationErrorResponseSchema.parse(await res.json());
  expect(parseRes.status).toBe(400);
  expect(parseRes.data).not.toBe(undefined);
  expect(parseRes.data?.length).not.toBe(0);
  expect(parseRes.data[0].message).toBe(
    '"categoryName" is not allowed to be empty',
  );
});

test("Conflict POST test", async ({
  categoriesRequest,
  createdCategory,
  dbCollection,
}) => {
  const res = await categoriesRequest.create(
    createdCategory.categoryName,
    process.env.API_SECRET_KEY,
  );
  expect(res.status()).toBe(409);

  const parseRes = ConflictErrorResponseSchema.parse(await res.json());
  expect(parseRes.status).toBe(409);
  expect(parseRes.message).toBe("A resource with this data already exists.");
  expect(parseRes.data.field).toBe("categoryName");
  expect(parseRes.data.value).toBe(createdCategory.categoryName);

  const dbRes = await dbCollection
    .find({ categoryName: createdCategory.categoryName })
    .toArray();
  expect(dbRes.length).toBe(1);
  expect(dbRes[0]._id).toEqual(new ObjectId(createdCategory._id));
});

const validBounds = [2, 50];
for (const bound of validBounds) {
  test(`Valid bound ${bound} test`, async ({
    categoriesRequest,
    dbCollection,
  }) => {
    let testCategoryId;
    const newVal = randomUUID().slice(0, 8).repeat(bound).slice(0, bound);
    try {
      const res = await categoriesRequest.create(
        newVal,
        process.env.API_SECRET_KEY,
      );
      expect(res.status()).toBe(201);

      const parseRes = SingleCategorySchema.parse(await res.json());
      testCategoryId = parseRes.data._id;
      expect(parseRes.status).toBe(201);
      expect(parseRes.message).toBe("Successfully created a category!");
      expect(parseRes.data.categoryName).toBe(newVal);

      const neededCategory = await dbCollection.findOne({
        _id: new ObjectId(parseRes.data._id),
      });
      expect(neededCategory).not.toBeNull();
      expect(neededCategory?.categoryName).toBe(newVal);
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
}

const invalidBounds = [
  {
    value: 1,
    message: "Ім'я категорії повинно містити щонайменше 2 символи",
  },
  {
    value: 51,
    message: "Ім'я категорії не повинно перевищувати 50 символів",
  },
];
for (const bound of invalidBounds) {
  test(`Invalid bound ${bound.value} test`, async ({
    categoriesRequest,
    dbCollection,
  }) => {
    const newVal = randomUUID()
      .slice(0, 8)
      .repeat(bound.value)
      .slice(0, bound.value);
    const res = await categoriesRequest.create(
      newVal,
      process.env.API_SECRET_KEY,
    );
    expect(res.status()).toBe(400);

    const parseRes = ValidationErrorResponseSchema.parse(await res.json());
    expect(parseRes.status).toBe(400);
    expect(parseRes.message).toBe(bound.message);

    const dbRes = await dbCollection.findOne({
      categoryName: newVal,
    });
    expect(dbRes).toBeNull();
  });
}
