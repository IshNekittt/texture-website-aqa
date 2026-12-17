import { APIRequestContext } from "@playwright/test";

export default class CategoriesApi {
  constructor(private readonly request: APIRequestContext) {}

  async getAll() {
    return await this.request.get("/categories");
  }

  async getById(id: string) {
    return await this.request.get(`/categories/${id}`);
  }

  async create(newCategory: string, apiKey?: string) {
    return await this.request.post(`/categories`, {
      data: {
        categoryName: newCategory,
      },
      headers: apiKey ? { "X-API-Key": apiKey } : undefined,
    });
  }
  async update(id: string, newCategory: string, apiKey?: string) {
    return await this.request.patch(`/categories/${id}`, {
      data: {
        categoryName: newCategory,
      },
      headers: apiKey ? { "X-API-Key": apiKey } : undefined,
    });
  }

  async delete(id: string, apiKey?: string) {
    return await this.request.delete(`/categories/${id}`, {
      headers: apiKey ? { "X-API-Key": apiKey } : undefined,
    });
  }
}
