# Step-by-Step Plan: Simple Users API (Beginner)

A learning plan to build a Users API in NestJS. Follow the steps in order. Each step builds on the previous one.

**What you’ll build**

- **Routes:** `GET /users`, `GET /users/:id`, `POST /users`, `PUT /users/:id`, `DELETE /users/:id`
- **Concepts:** Controllers, Services, DTOs, Validation

**What you’ll use**

- **TypeORM** for the database layer and **SQLite** for storage (no DB server to install; data is stored in a file). You can switch to PostgreSQL or MySQL later by changing the connection config.

---

## Step 1: Create the Users module

**Goal:** Add a `UsersModule` so all user-related code lives in one place.

1. Create folder: `src/users/`
2. Create file: `src/users/users.module.ts`
3. In that file:
   - Import `Module` from `@nestjs/common`
   - Create a class `UsersModule` with the `@Module()` decorator
   - Set `controllers: []` and `providers: []` for now (you’ll fill these in later)
4. In `src/app.module.ts`:
   - Import `UsersModule`
   - Add `UsersModule` to the `imports` array

**Check:** App still runs (`npm run start:dev`) and `GET /` still returns "Hello World!".

**Learn:** Modules group a feature. The root module “imports” feature modules.

---

## Step 2: Add a database and User entity

**Goal:** Configure TypeORM with SQLite and define a `User` entity so Nest can read/write users in a real database.

### 2.1 Install database packages

```bash
npm install @nestjs/typeorm typeorm sqlite3
```

- **@nestjs/typeorm** — Nest integration for TypeORM
- **typeorm** — ORM (maps entities to tables, runs queries)
- **sqlite3** — SQLite driver (database lives in a file, no server needed)

### 2.2 Configure TypeORM in the root module

1. Open `src/app.module.ts`.
2. Import `TypeOrmModule` from `@nestjs/typeorm`.
3. Add `TypeOrmModule.forRoot({ ... })` to the `imports` array. Use options like:
   - **type:** `'sqlite'`
   - **database:** `'src/data/database.sqlite'` (file in the `src/data/` folder; create the folder if needed)
   - **entities:** `[User]` — you’ll create this entity next; you can use a path like `[__dirname + '/**/*.entity{.ts,.js}']` so you don’t list every entity by name
   - **synchronize:** `true` (only for dev — creates/updates tables from entities; set `false` in production and use migrations instead)

Example:

```ts
TypeOrmModule.forRoot({
  type: 'sqlite',
  database: 'src/data/database.sqlite',
  entities: [User],   // import User from './users/entities/user.entity'
  synchronize: true,
}),
```

(You’ll add the `User` import at the top of `app.module.ts` after creating the entity in 2.3.)

### 2.3 Create the User entity

1. Create file: `src/users/entities/user.entity.ts` (or `src/users/user.entity.ts`).
2. Define a **TypeORM entity** (a class that maps to a table):
   - Import `Entity`, `Column`, `PrimaryGeneratedColumn` from `typeorm`.
   - Decorate the class with `@Entity('users')` (table name).
   - **id:** `@PrimaryGeneratedColumn()` or `@PrimaryGeneratedColumn('uuid')` — auto-generated primary key.
   - **name:** `@Column()` (string).
   - **email:** `@Column()` (string); you can add `unique: true` if you want.

Example:

```ts
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  email: string;
}
```

### 2.4 Register the entity in UsersModule

1. Open `src/users/users.module.ts`.
2. Import `TypeOrmModule` from `@nestjs/typeorm`.
3. Add `TypeOrmModule.forFeature([User])` to the `imports` array. This makes the `User` repository available to inject in `UsersService` in Step 3.

**Check:** Run `npm run start:dev`. The app should start and TypeORM will create `users.db` and a `users` table (if synchronize is true). No routes yet.

**Learn:** Entities define your table shape. TypeORM turns them into SQL. `forRoot` configures the DB connection; `forFeature([User])` registers the repository for that entity in the module.

---

## Step 3: Implement the service (CRUD) with the database

**Goal:** Implement create, read all, read one, update, delete in the service using the TypeORM repository.

1. Create file: `src/users/users.service.ts` (if not already created).
2. Inject the TypeORM repository:
   - Import `InjectRepository` from `@nestjs/typeorm`, `Repository` from `typeorm`, and your `User` entity.
   - In the constructor: `constructor(@InjectRepository(User) private userRepo: Repository<User>) {}`
3. Add these methods (use the repository instead of an array):
   - **findAll()** — `return this.userRepo.find()`
   - **findOne(id: number)** — `return this.userRepo.findOne({ where: { id } })`; if null, throw `NotFoundException` from `@nestjs/common`
   - **create(createUserDto)** — `this.userRepo.create(createUserDto)` then `this.userRepo.save(user)`, or `this.userRepo.save(createUserDto)` and return the saved user (accept a plain object for now; you’ll add a DTO in Step 4)
   - **update(id: number, updateUserDto)** — load the user with `findOne` (or `findOneBy`), throw `NotFoundException` if not found; assign update fields onto the user, then `this.userRepo.save(user)` and return the updated user
   - **remove(id: number)** — load the user, throw if not found; `this.userRepo.remove(user)` or `this.userRepo.delete(id)`, then return something sensible (e.g. the removed user or a message)

**Check:** App compiles and runs. No routes yet; you can unit test the service or add the controller in Step 5 and test via HTTP.

**Learn:** The service uses the repository to talk to the database. Controllers will only call these service methods.

---

## Step 4: Create DTOs (Data Transfer Objects)

**Goal:** Use DTOs for request bodies so you have clear types and a place to add validation.

1. Create folder: `src/users/dto/`
2. Create file: `src/users/dto/create-user.dto.ts`
   - Define class `CreateUserDto` with properties: e.g. `name`, `email` (and any others you use)
   - Add a short comment that validation will be added in a later step
3. Create file: `src/users/dto/update-user.dto.ts`
   - Define class `UpdateUserDto` with the same (or a subset of) properties as create, but make each property **optional** (e.g. `name?: string`, `email?: string`)
   - Optional: extend or reuse `CreateUserDto` with a partial type

**Check:** App compiles. You’re not using these in the controller yet; next step you will.

**Learn:** DTOs describe the shape of data coming in (e.g. POST/PUT body). They keep controllers clean and prepare for validation.

---

## Step 5: Wire the controller and routes

**Goal:** Expose HTTP endpoints that call the service.

1. Create file: `src/users/users.controller.ts`
2. Use `@Controller('users')` so all routes are under `/users`
3. Inject `UsersService` in the constructor
4. Add route handlers:
   - **GET /users** — `@Get()` → call `usersService.findAll()`, return the array
   - **GET /users/:id** — `@Get(':id')` → get `id` with `@Param('id', ParseIntPipe)` (so it’s a number), call `usersService.findOne(id)`, return user or 404
   - **POST /users** — `@Post()` → body with `@Body() createUserDto: CreateUserDto` → call `usersService.create(createUserDto)`, return created user (and optionally set HTTP 201)
   - **PUT /users/:id** — `@Put(':id')` → `@Param('id', ParseIntPipe)` and `@Body() updateUserDto: UpdateUserDto` → call `usersService.update(id, updateUserDto)`, return updated user or 404
   - **DELETE /users/:id** — `@Delete(':id')` → `@Param('id', ParseIntPipe)` → call `usersService.remove(id)`, return appropriate status or body
5. In `src/users/users.module.ts`, add `UsersController` to `controllers` and `UsersService` to `providers`

**Check:** Test with curl or Postman:

- `GET http://localhost:3000/users`
- `GET http://localhost:3000/users/1` (use a real id returned from POST)
- `POST http://localhost:3000/users` with body `{ "name": "Jane", "email": "jane@example.com" }`
- `PUT http://localhost:3000/users/1` with body `{ "name": "Jane Updated" }` (use a real id)
- `DELETE http://localhost:3000/users/1` (use a real id)

**Learn:** Controllers map HTTP methods and paths to service methods. They stay thin: parse params/body, call service, return result.

---

## Step 6: Add validation (global ValidationPipe)

**Goal:** Validate request bodies so invalid data is rejected before it reaches the service.

1. Install packages:
   - `class-validator`
   - `class-transformer`
2. In `src/main.ts`:
   - Add a global `ValidationPipe` (e.g. `app.useGlobalPipes(new ValidationPipe())`). Use options like `whitelist: true` to strip unknown properties and `forbidNonWhitelisted: true` if you want to reject them.
3. In your DTOs, add validation decorators from `class-validator`:
   - **CreateUserDto:** e.g. `@IsString()`, `@IsEmail()`, `@IsNotEmpty()` (or `@MinLength`, `@MaxLength`) on `name` and `email`
   - **UpdateUserDto:** same decorators but on optional fields (e.g. `@IsOptional()` plus the rest)

**Check:** Send invalid data (e.g. invalid email, missing required field) and confirm you get 400 with validation error messages.

**Learn:** DTOs + ValidationPipe + class-validator give you declarative validation and consistent error responses.

---

## Step 7: Polish (optional)

- **HTTP status codes:** Use `@HttpCode()` or Nest’s decorators where it helps (e.g. 201 for POST).
- **Not found:** In the service, throw `NotFoundException` from `@nestjs/common` when a user is not found; Nest will respond with 404.
- **IDs:** Decide if you use numeric IDs or UUIDs; generate them in the service on create.

---

## Step 8: Custom response shape (optional)

**Goal:** Return a consistent JSON shape from your Users API (e.g. always `{ success, data, message }`), instead of raw entities or strings.

### 8.1 Decide on a response format

Pick a simple structure, for example:

- **success:** boolean
- **data:** the main payload (`User` or `User[]`) — can be `null` for DELETE
- **message:** human-readable message

Example responses:

- `GET /users` → `{ "success": true, "data": [ ...users ], "message": "Users fetched successfully" }`
- `GET /users/:id` → `{ "success": true, "data": { ...user }, "message": "User fetched successfully" }`
- `POST /users` → `{ "success": true, "data": { ...createdUser }, "message": "User created successfully" }`
- `DELETE /users/:id` → `{ "success": true, "data": null, "message": "User deleted successfully" }`

### 8.2 Implement it in the controller (simple way)

In `src/users/users.controller.ts`, instead of returning the raw service result, wrap it:

- `findAll()` → call `this.userService.findAll()` and return `{ success: true, data: users, message: 'Users fetched successfully' }`
- `findOne()` → same idea, but for a single user
- `create()` → return created user wrapped with a message
- `update()` → return updated user wrapped with a message
- `delete()` → return `{ success: true, data: null, message: 'User deleted successfully' }`

You can optionally define a TypeScript interface or generic type like `ApiResponse<T>` to reuse in all methods.

### 8.3 (Optional) Use an interceptor for all routes

Later, when you’re more comfortable, you can create a **Nest interceptor** that wraps all successful responses into your `{ success, data, message }` shape automatically. For now, doing it directly in `UsersController` keeps it beginner-friendly and explicit.

---

## Summary checklist

| Step | Topic        | Deliverable |
|------|--------------|-------------|
| 1    | Module       | `UsersModule` created and imported in `AppModule` |
| 2    | Database + entity | TypeORM + SQLite configured; `User` entity; `TypeOrmModule.forFeature([User])` in `UsersModule` |
| 3    | Service      | `findAll`, `findOne`, `create`, `update`, `remove` using the User repository |
| 4    | DTOs         | `CreateUserDto`, `UpdateUserDto` in `dto/` |
| 5    | Controller   | GET /users, GET /users/:id, POST, PUT, DELETE |
| 6    | Validation   | ValidationPipe + class-validator on DTOs |
| 7    | Polish       | Status codes, NotFoundException, ID strategy |
| 8    | Custom response | Consistent `{ success, data, message }` shape from Users controller |

When you’re done, you’ll have a Users API with a real SQLite database and practice with controllers, services, DTOs, validation, and shaping consistent responses. To use PostgreSQL or MySQL later, change the `type` and connection options in `TypeOrmModule.forRoot()` and install the right driver (e.g. `pg` or `mysql2`).
