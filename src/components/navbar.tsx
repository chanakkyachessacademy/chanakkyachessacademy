import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { NavbarClient } from "./navbar-client";
import { getCachedGlobal } from "@/utilities/getGlobals";
import type { Header, Page, Post } from "@/payload-types";
import type { AcademyDisplay } from '@/lib/academy/branding'

export async function Navbar({ brand }: { brand?: AcademyDisplay }) {
    const user = await getCurrentUser();
    const userName = user ? user.name || user.email : null;

    // Fetch dynamic nav items from Payload CMS
    const headerData: Header = await getCachedGlobal("header", 1)();

    const dynamicNavItems =
        (headerData?.navItems || [])
            .map(({ link }) => {
                const { type, url, reference, label } = link;
                let href = url || "#";

                if (type === "reference" && typeof reference?.value === "object") {
                    const val = reference.value as Page | Post;
                    href = `${reference?.relationTo !== "pages"
                            ? `/${reference?.relationTo}`
                            : ""
                        }/${val.slug}`;
                }

                return {
                    name: label,
                    href,
                };
            })
            .filter((item) => item.name) || [];

    return (
        <NavbarClient
            brand={brand}
            user={user}
            userName={userName}
            cmsNavItems={dynamicNavItems.filter(item => /^(\/(?!\/)|https?:\/\/)/i.test(item.href))}

        />
    );
}
