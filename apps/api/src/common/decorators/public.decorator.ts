import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "isPublic";

/** Marks a route as accessible without an API key even when REQUIRE_API_KEY=true. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
