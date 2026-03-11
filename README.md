# NestJS — Learn Step by Step

A minimal NestJS app to learn how the framework works. This README explains the project and core concepts in order.

---

## What this project does

- Runs an HTTP server on port 3000 (or `process.env.PORT`).
- One route: **GET /** returns `"Hello World!"`.
- The response is built in a **service** and returned by a **controller**.

---

## Step 1: How the app starts

**File: `src/main.ts`**

```ts
const app = await NestFactory.create(AppModule);
await app.listen(process.env.PORT ?? 3000);
```

- **NestFactory.create(AppModule)** creates the application from the **root module** (`AppModule`).
- **app.listen(...)** starts the HTTP server. Default port is 3000.

**Run it:** `npm install` then `npm run start:dev`. Open http://localhost:3000 — you should see `Hello World!`.

---

## Step 2: Modules

**File: `src/app.module.ts`**

```ts
@Module({
  imports: [],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

- A **module** is a container. It declares which **controllers** (HTTP routes) and **providers** (injectable services) belong to this part of the app.
- **imports** — other modules this module uses (empty here).
- **controllers** — classes that handle HTTP requests.
- **providers** — classes Nest can create and inject (e.g. services).

Everything in NestJS is organized around modules. The root is `AppModule`.

---

## Step 3: Controllers

**File: `src/app.controller.ts`**

```ts
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
```

- **@Controller()** — no argument means the routes are at the **root** path (`/`).
- **@Get()** — handles **GET** requests. There are also `@Post()`, `@Put()`, `@Delete()`, `@Patch()`.
- **constructor(private readonly appService: AppService)** — Nest **injects** `AppService` for you. You don’t call `new AppService()`.

So **GET /** is handled by `getHello()`, which delegates to the service and returns the string.

---

## Step 4: Services

**File: `src/app.service.ts`**

```ts
@Injectable()
export class AppService {
  getHello(): string {
    console.log('Hello World! from AppService');
    return 'Hello World!';
  }
}
```

- **@Injectable()** marks the class as a **provider**. Nest can instantiate it and inject it into controllers (or other services).
- Business logic lives here. Controllers stay thin: they call the service and return the result.

---

## Request flow (this app)

1. Request **GET /** hits the app.
2. Nest routes it to **AppController.getHello()** (because of `@Controller()` and `@Get()`).
3. The controller calls **AppService.getHello()** (injected in the constructor).
4. The service returns `"Hello World!"`.
5. The controller returns that string to the client.

---

## Project structure

```
src/
  main.ts          — Entry point: creates app from AppModule, listens on port
  app.module.ts    — Root module: wires AppController and AppService
  app.controller.ts — Handles GET /
  app.service.ts   — Returns "Hello World!"
```

---

## Commands

```bash
npm install          # Install dependencies
npm run start        # Run once
npm run start:dev    # Run with watch (recommended while learning)
npm run start:prod   # Production build and run
npm run test         # Unit tests
```

---

## Concepts to remember

| Concept | Role |
|--------|------|
| **Module** | Groups controllers and providers; can import other modules. |
| **Controller** | Handles HTTP: defines routes and calls services. |
| **Service** | Holds business logic; marked with `@Injectable()`. |
| **Dependency injection** | Nest creates and injects providers (e.g. services) via the constructor. |

---

## Next steps

From here you can: add more routes with `@Get('path')`, `@Post()`, etc.; use `@Param()`, `@Query()`, `@Body()` to read request data; create new modules for new features; add validation and a database. The [NestJS docs](https://docs.nestjs.com) are the best place to go deeper.
