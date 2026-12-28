export interface NavItem {
  label: string;
  href: string;
}

export interface StatItem {
  value: string;
  label: string;
}

export interface ServiceItem {
  index: string;
  category: string;
  title: string;
  description: string;
  deliverable: string;
  packageMatch: string;
  featured?: boolean;
}

export interface ProjectItem {
  id: string;
  eyebrow: string;
  status?: 'Ongoing' | 'Concept';
  featured?: boolean;
  headline: string;
  title: string;
  meta: string;
  image: string;
  imageAlt: string;
  summary: string;
  challenge: string;
  approach: string;
  capabilities: string[];
  packageMatch: string;
  liveUrl?: string;
  previewImage?: string;
}

export interface PricingTier {
  id: string;
  tier: string;
  name: string;
  priceLabel: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}

export const HERO_IMAGE = '/src/assets/images/hero_deaw_workspace_nofaces_1798166471574.jpg';

export const NAV_ITEMS: NavItem[] = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Projects', href: '#work' },
  { label: 'Contact', href: '#contact' },
];

export const HERO_STATS: StatItem[] = [
  { value: '10+', label: 'Years industry experience' },
  { value: 'AI', label: 'Web development focus' },
  { value: 'SMB', label: 'Practical business solutions' },
];

export const EXPERTISE_LIST: string[] = [
  'Automation',
  'Sales',
  'Marketing',
  'AI Integration',
  'Web Development',
];

export const SERVICES: ServiceItem[] = [
  {
    index: '01',
    category: 'Web',
    title: 'Website Development',
    description:
      'Responsive, modern business websites and campaign landing pages structured for clarity, speed, and direct customer inquiries.',
    deliverable: 'Landing pages & multi-page sites',
    packageMatch: 'Business Website',
    featured: true,
  },
  {
    index: '02',
    category: 'AI',
    title: 'AI Integration',
    description:
      'Practical AI chatbots, website assistants, and guided inquiry experiences tailored to your products, services, and common customer questions.',
    deliverable: 'Website assistants & Q&A flows',
    packageMatch: 'AI-Enhanced Website',
  },
  {
    index: '03',
    category: 'Automation',
    title: 'Workflow Solutions',
    description:
      'Mapping repetitive operational tasks and designing simpler digital workflows that cut down manual handoffs between inquiry and follow-up.',
    deliverable: 'Process mapping & workflow design',
    packageMatch: 'AI-Enhanced Website',
  },
  {
    index: '04',
    category: 'Growth',
    title: 'Digital Business Solutions',
    description:
      'Marketing-focused digital experiences connecting clear positioning, conversion-ready page layouts, and practical customer engagement.',
    deliverable: 'Campaign pages & lead funnels',
    packageMatch: 'Landing Page',
    featured: true,
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'talaga-tomohon-homestay',
    eyebrow: 'Featured Build',
    status: 'Ongoing',
    featured: true,
    headline: 'Building the digital presence for Talaga Tomohon Homestay.',
    title: 'Talaga Tomohon Homestay',
    meta: 'Ongoing project · Web development & digital experience',
    image: '/assets/aistudio/IMG_3838_9b648712.jpeg',
    imageAlt: 'Screenshot of the Talaga Tomohon Homestay website overlooking Mount Lokon',
    summary:
      'An active, ongoing project currently in development. Talaga Tomohon Homestay brings together clean editorial web design, structured digital storytelling, and practical inquiry flows built around real business goals.',
    challenge:
      'Creating a welcoming, clear online presence that reflects the character of Talaga Tomohon Homestay while keeping navigation simple and inquiries effortless on any device.',
    approach:
      'Iterative design and development focusing on calm visual pacing, mobile-ready layout, clear information architecture, and room for practical digital and AI-assisted enhancements as the project grows.',
    capabilities: [
      'Brand-aligned responsive web design',
      'Clear content & page architecture',
      'Mobile-first performance & legibility',
      'Planned digital & inquiry workflow integration',
    ],
    packageMatch: 'Business Website',
    liveUrl: '/assets/aistudio/rumah-lokon-website_a5d92b79.pdf',
    previewImage: '/assets/talaga-tomohon-preview.jpg',
  },
  {
    id: 'business-website-concept',
    eyebrow: 'Business Website',
    headline: 'Structuring a clearer customer journey.',
    title: 'Business Website Concept',
    meta: 'Responsive design · Lead generation',
    image: '/src/assets/images/project_web_vibrant_1798166272127.jpg',
    imageAlt: 'Silver laptop on bright terrazzo desk showing a vibrant cyan, crimson, and white modern website layout',
    summary:
      'A concept multi-page company website designed for small and medium businesses that need credible positioning and a frictionless path from landing to inquiry.',
    challenge:
      'Many growing SMBs outgrow basic template pages where service details feel scattered and visitors struggle to understand how to start a conversation.',
    approach:
      'Clear editorial hierarchy, concise service breakdowns, responsive grid spacing, and a validated inquiry flow built to capture qualified project context on the first touch.',
    capabilities: [
      'Responsive multi-section architecture',
      'Service clarity & inquiry routing',
      'Foundational on-page SEO structure',
      'Accessible typography & contrast',
    ],
    packageMatch: 'Business Website',
  },
  {
    id: 'ai-assistant-concept',
    eyebrow: 'AI Integration',
    headline: 'Intelligent customer support.',
    title: 'AI Assistant Concept',
    meta: 'Conversational interface · AI experience',
    image: '/src/assets/images/project_ai_vibrant_1798166272364.jpg',
    imageAlt: 'Sleek dark tablet floating over bright white stone with vibrant cyan and crimson light reflections displaying colorful chat bubbles',
    summary:
      'A grounded website assistant concept (similar to the live DEAW assistant on this page) that answers recurring visitor questions and guides prospects toward submitting a brief.',
    challenge:
      'Prospective customers frequently browse after hours with quick questions about scope, services, or whether a studio fits their needs.',
    approach:
      'A focused, brand-grounded AI assistant wired via a secure server-side API route with clear guardrails, suggested prompts, and direct handoff to the contact form.',
    capabilities: [
      'Brand-grounded system instructions',
      'Multi-turn conversational UI',
      'Server-side Gemini API integration',
      'Graceful loading & error handling',
    ],
    packageMatch: 'AI-Enhanced Website',
  },
  {
    id: 'workflow-concept',
    eyebrow: 'Automation',
    headline: 'Making workflows simpler.',
    title: 'Workflow Concept',
    meta: 'Process design · Automation',
    image: '/src/assets/images/project_workflow_vibrant_1798166273410.jpg',
    imageAlt: 'Interlocking precision geometric blocks in crimson, cobalt blue, electric cyan, white, and silver aligned on sunlit stone',
    summary:
      'A modular operational blueprint demonstrating how inquiry intake, qualification, and internal follow-up can move smoothly without repetitive copy-pasting.',
    challenge:
      'Small teams often lose hours manually sorting contact emails, chasing missing project details, and updating separate spreadsheets.',
    approach:
      'Structured intake fields combined with logical workflow checkpoints informed by over a decade of hands-on automation engineering experience.',
    capabilities: [
      'Structured lead intake schemas',
      'Automated qualification checkpoints',
      'Clear human-in-the-loop handoffs',
      'Documentation for non-technical teams',
    ],
    packageMatch: 'AI-Enhanced Website',
  },
  {
    id: 'marketing-landing-page',
    eyebrow: 'Digital Marketing',
    headline: 'From visitor to customer.',
    title: 'Marketing Landing Page',
    meta: 'Conversion-focused design',
    image: '/src/assets/images/project_marketing_vibrant_1798166271869.jpg',
    imageAlt: 'Overhead view of a bright sunlit design desk with colorful layout grids, blue and crimson swatch cards, and fresh eucalyptus',
    summary:
      'A focused single-page campaign layout built to introduce a specific offer, answer buyer objections clearly, and drive direct inquiries.',
    challenge:
      'Sending campaign traffic to a crowded homepage dilutes attention and makes it harder for visitors to take one clear next step.',
    approach:
      'Disciplined single-offer pacing, scannable value statements, mobile-first spacing, and a streamlined contact form positioned at the moment of decision.',
    capabilities: [
      'Single-goal narrative structure',
      'Mobile-ready responsive layout',
      'Direct CTA placement & clarity',
      'Fast, lightweight front-end build',
    ],
    packageMatch: 'Landing Page',
  },
];

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'starter',
    tier: 'Starter',
    name: 'Landing Page',
    priceLabel: 'Custom quote',
    description: 'For a new business, service launch, or focused campaign.',
    features: [
      'Single-page website',
      'Responsive desktop & mobile layout',
      'Validated contact section',
    ],
  },
  {
    id: 'business',
    tier: 'Business',
    name: 'Business Website',
    priceLabel: 'Custom quote',
    description: 'For growing businesses building a credible digital presence.',
    features: [
      'Multiple pages & clear structure',
      'Custom editorial design system',
      'SEO foundations & fast loading',
    ],
    highlighted: true,
  },
  {
    id: 'ai-solutions',
    tier: 'AI Solutions',
    name: 'AI-Enhanced Website',
    priceLabel: 'Custom quote',
    description: 'For businesses exploring practical AI and smarter workflows.',
    features: [
      'Complete website development',
      'AI integration planning',
      'Website assistant & chatbot options',
    ],
  },
];

export const CHAT_STARTERS: string[] = [
  'What services does DEAW offer?',
  'How do custom quotes work?',
  'Can you add an AI assistant to my site?',
];
