import { academyConfig } from '@/config/academy.config';

/**
 * Social links and Contact info re-exported directly from academyConfig.
 * Modifying src/config/academy.config.ts automatically updates these.
 */
export const SOCIAL_LINKS = {
    facebook: academyConfig.social.facebook,
    twitter: academyConfig.social.twitter,
    instagram: academyConfig.social.instagram,
    linkedin: academyConfig.social.linkedin,
    youtube: academyConfig.social.youtube,
};

export const CONTACT_INFO = {
    address: academyConfig.contact.address,
    phone: academyConfig.contact.phone,
    email: academyConfig.contact.email,
    website: academyConfig.contact.website,
    city: academyConfig.contact.city,
    country: academyConfig.contact.country,
};

export const PLAN_LEVELS: Record<string, number> = {
    'none': 0,
    'beginner': 1,
    'intermediate': 2,
    'advanced': 3
};

export const DIFFICULTY_LEVELS: Record<string, number> = {
    'beginner': 1,
    'intermediate': 2,
    'advanced': 3
};
