import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, expect, it } from "vitest";

// Runs supabase/schema.sql in an in-process Postgres and checks who can do what.
const schema = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8");

// The parts of a Supabase project that the schema relies on.
const supabaseStub = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create schema storage;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (id int primary key, bucket_id text);
`;

const CUSTOMER = "00000000-0000-0000-0000-000000000001";
const ADMIN = "00000000-0000-0000-0000-000000000002";
const PRODUCT = "00000000-0000-0000-0000-0000000000aa";
const ORDER = "00000000-0000-0000-0000-0000000000bb";

let db: PGlite;

async function as(role: string, uid: string, sql: string) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('test.uid', $1, true)", [uid]);
    await tx.exec(`set local role ${role}`);
    return tx.query<Record<string, unknown>>(sql);
  });
}

async function value(sql: string) {
  const { rows } = await db.query<Record<string, unknown>>(sql);
  return Object.values(rows[0])[0];
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(supabaseStub);
  await db.exec(schema);
  await db.exec(schema); // re-running must be safe
}, 30_000);

beforeEach(async () => {
  await db.exec(`
    delete from orders; delete from products; delete from auth.users;
    insert into auth.users values
      ('${CUSTOMER}', '{"full_name":"Asha"}'), ('${ADMIN}', '{"full_name":"Admin"}');
    update profiles set role = 'admin' where id = '${ADMIN}';
    insert into products (id, name, slug, price_paise, stock)
      values ('${PRODUCT}', 'Mug', 'mug', 50000, 5);
    insert into orders (id, user_id, subtotal_paise, total_paise, razorpay_order_id)
      values ('${ORDER}', '${CUSTOMER}', 100000, 109900, 'order_1');
    insert into order_items (order_id, product_id, product_name, unit_price_paise, quantity)
      values ('${ORDER}', '${PRODUCT}', 'Mug', 50000, 2);
  `);
});

it("creates a profile when someone signs up", async () => {
  expect(await value(`select full_name from profiles where id = '${CUSTOMER}'`)).toBe("Asha");
});

it("lets customers edit their name but not make themselves admin", async () => {
  await as("authenticated", CUSTOMER, "update profiles set full_name = 'Asha R'");
  await expect(
    as("authenticated", CUSTOMER, "update profiles set role = 'admin'")
  ).rejects.toThrow("permission denied");
});

it("reduces stock once, however often a payment is reported", async () => {
  const pay = "select mark_order_paid('order_1', 'pay_1') as changed";
  expect((await as("service_role", "", pay)).rows[0].changed).toBe(true);
  expect((await as("service_role", "", pay)).rows[0].changed).toBe(false);
  expect(await value("select stock from products")).toBe(3);
  expect(await value("select status from orders")).toBe("paid");
});

it("does not move a shipped order back to paid", async () => {
  await db.exec("update orders set status = 'shipped'");
  await as("service_role", "", "select mark_order_paid('order_1', 'pay_1')");
  expect(await value("select status from orders")).toBe("shipped");
  expect(await value("select stock from products")).toBe(5);
});

it.each(["anon", "authenticated"])("stops %s from marking orders paid", async (role) => {
  await expect(
    as(role, CUSTOMER, "select mark_order_paid('order_1', 'pay_1')")
  ).rejects.toThrow("permission denied");
});

it("lets only admins change products and order status", async () => {
  await as("authenticated", CUSTOMER, "update products set price_paise = 1");
  await as("authenticated", CUSTOMER, "update orders set status = 'delivered'");
  expect(await value("select price_paise from products")).toBe(50000);
  expect(await value("select status from orders")).toBe("pending");

  await as("authenticated", ADMIN, "update products set price_paise = 60000");
  await as("authenticated", ADMIN, "update orders set status = 'shipped'");
  expect(await value("select price_paise from products")).toBe(60000);
  expect(await value("select status from orders")).toBe("shipped");
});

it("shows orders only to their owner and admins", async () => {
  const select = "select id from orders";
  await expect(as("anon", "", select)).rejects.toThrow("permission denied");
  expect((await as("authenticated", CUSTOMER, select)).rows).toHaveLength(1);
  expect((await as("authenticated", ADMIN, select)).rows).toHaveLength(1);
  expect(
    (await as("authenticated", "00000000-0000-0000-0000-000000000003", select)).rows
  ).toHaveLength(0);
});
