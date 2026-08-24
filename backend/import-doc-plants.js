const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "greenleaf.db");
const db = new Database(dbPath);

const documentPlants = [
    // 1. Indoor Plants
    {
        name: "Peace Lily (Spathiphyllum)",
        category: "Indoor Plant",
        description: "Elegant indoor plant with deep glossy leaves and serene white blooms.",
        price: 349,
        rating: 4.8,
        sunlight: "Low to medium indirect light",
        watering: "Once a week (when topsoil feels dry)",
        height: "1.5 – 2 feet",
        potSize: "6 – 8 inches",
        careLevel: "Easy",
        suitablePlace: "Living room, bedroom, or office desk",
        careInstructions: "Wipe leaves with a damp cloth; drooping leaves signal it needs water immediately.",
        plantType: "Indoor Flowering Foliage Plant",
        benefits: [
            "Known for efficient indoor air purification.",
            "Neutralizes common household toxins like formaldehyde and benzene.",
            "Thrives in low to medium indirect light conditions.",
            "Signals it needs water by drooping (very beginner-friendly).",
            "Increases indoor humidity levels, which is good for dry environments.",
            "The elegant white blooms enhance home or office aesthetic.",
            "Generally easy to care for and durable.",
            "Requires only moderate watering, preventing waterlogged soil."
        ]
    },
    {
        name: "Money Plant (Pothos)",
        category: "Indoor Plant",
        description: "Fast-growing climber with vibrant green, heart-shaped leaves.",
        price: 299,
        rating: 4.9,
        sunlight: "Bright indirect to low light",
        watering: "Every 5–7 days",
        height: "2 – 5 feet (with moss stick)",
        potSize: "6 – 10 inches",
        careLevel: "Very Easy",
        suitablePlace: "Balcony grill, bookshelf, or window corner",
        careInstructions: "Prune trailing stems to encourage bushier growth.",
        plantType: "Climbing / Trailing Vine",
        benefits: [
            "Extremely easy to care for and ideal for beginners.",
            "Efficiently purifies the air and removes indoor pollutants.",
            "Extremely high drought tolerance (can survive neglect).",
            "Highly versatile and can be grown on trellises, in hanging baskets, or simply on furniture.",
            "Tolerates a wide range of light, from low to bright indirect.",
            "Fast-growing, providing lush greenery quickly.",
            "Easy to propagate from stem cuttings.",
            "Believed in some cultures to bring good luck and prosperity."
        ]
    },
    {
        name: "Snake Plant (Sansevieria)",
        category: "Indoor Plant",
        description: "Hardy architectural plant featuring upright, sword-like yellow-bordered leaves.",
        price: 449,
        rating: 4.9,
        sunlight: "Low light to full bright indirect light",
        watering: "Every 10–14 days (drought-tolerant)",
        height: "2 – 3 feet",
        potSize: "6 – 8 inches",
        careLevel: "Very Easy",
        suitablePlace: "Bedroom, hallway, or corners",
        careInstructions: "Avoid overwatering; keep soil dry between watering cycles.",
        plantType: "Upright Succulent",
        benefits: [
            "Excellent for low-light corners where most other plants fail.",
            "Low water requirement; highly resistant to under-watering.",
            "One of the top air-purifying plants verified by NASA.",
            "Uniquely converts CO2 to oxygen at night (CAM photosynthesis), making it good for bedrooms.",
            "Highly durable and tolerant of indoor neglect.",
            "Modern, structural look provides immediate aesthetic value.",
            "Less susceptible to common plant pests.",
            "Rarely needs repotting and stays neat."
        ]
    },
    {
        name: "Aglaonema (Chinese Evergreen)",
        category: "Indoor Plant",
        description: "Lush foliage plant with patterned, colorful green and pink leaves.",
        price: 399,
        rating: 4.7,
        sunlight: "Medium to low indirect light",
        watering: "Once every 7–10 days",
        height: "1 – 2 feet",
        potSize: "6 – 8 inches",
        careLevel: "Easy",
        suitablePlace: "Coffee table, reception desk, or tabletop",
        careInstructions: "Keep away from cold AC drafts and direct sun.",
        plantType: "Indoor Foliage Plant",
        benefits: [
            "Tolerates very low-light conditions.",
            "Offers vibrant foliage in various shades of green, red, and pink.",
            "Easy to care for and beginner-friendly.",
            "Requires infrequent watering.",
            "Effective at purifying indoor air by filtering common toxins.",
            "Tolerates indoor temperature variations.",
            "A great plant for offices or rooms with few windows.",
            "Known for its lush, compact growth habit."
        ]
    },
    {
        name: "ZZ Plant (Zamioculcas zamiifolia)",
        category: "Indoor Plant",
        description: "Ultra-hardy plant with thick stems and waxy, deep green leaves.",
        price: 499,
        rating: 4.9,
        sunlight: "Low to bright indirect light",
        watering: "Once every 2–3 weeks",
        height: "2 – 3 feet",
        potSize: "8 inches",
        careLevel: "Very Easy",
        suitablePlace: "Shaded corners, office desks, or windowless rooms",
        careInstructions: "Thrives on neglect; water only when the pot feels light.",
        plantType: "Indoor Architectural Plant",
        benefits: [
            "Thrives on neglect and requires very little watering.",
            "Extremely drought tolerant.",
            "Tolerates very low light conditions.",
            "Its waxy, deep green leaves provide unique visual texture.",
            "Effectively purifies indoor air.",
            "Rarely needs repotting and grows slowly.",
            "Highly durable and rarely gets pests or diseases.",
            "A modern and stylish architectural addition to any room."
        ]
    },
    {
        name: "Rubber Plant (Ficus elastica)",
        category: "Indoor Plant",
        description: "Bold statement plant with thick, leathery, dark burgundy-green leaves.",
        price: 429,
        rating: 4.8,
        sunlight: "Bright indirect light",
        watering: "Once a week",
        height: "3 – 5 feet",
        potSize: "8 – 10 inches",
        careLevel: "Moderate",
        suitablePlace: "Well-lit living room corners or near large windows",
        careInstructions: "Dust large leaves monthly to maintain photosynthesis efficiency.",
        plantType: "Indoor Foliage Tree",
        benefits: [
            "Striking appearance with large, glossy, dark green or burgundy leaves.",
            "Effective air purifier, especially for formaldehyde.",
            "Can be pruned to grow as a compact shrub or a large indoor tree.",
            "Relocating tolerant and generally easy to care for once established.",
            "Thrives in bright indirect light, adding drama to a sunny spot.",
            "Increases indoor humidity slightly through transpiration.",
            "Pest and disease resistant.",
            "Low maintenance and stable growth."
        ]
    },
    {
        name: "Spider Plant (Chlorophytum comosum)",
        category: "Indoor Plant",
        description: "Fast-propagating plant with arching ribbon leaves and cascading baby plantlets.",
        price: 249,
        rating: 4.6,
        sunlight: "Bright indirect light",
        watering: "1–2 times a week",
        height: "1 – 1.5 feet",
        potSize: "6 inches (hanging pot)",
        careLevel: "Easy",
        suitablePlace: "Hanging baskets, balcony ceilings, or floating shelves",
        careInstructions: "Use filtered water to prevent brown leaf tips.",
        plantType: "Hanging / Foliage Plant",
        benefits: [
            "Safe for pets (non-toxic).",
            "Excellent air purifier, highly effective against carbon monoxide.",
            "Easy for beginners to care for and very forgiving.",
            "Produces \"spiderettes\" (offsets) which are easy to propagate.",
            "Grows quickly and provides cascading greenery.",
            "Highly adaptable to various indoor light conditions, from low to bright.",
            "Requires moderate watering, preferring to dry out between waterings.",
            "The narrow, variegated leaves provide a unique wispy texture."
        ]
    },
    {
        name: "Parlor Palm (Chamaedorea elegans)",
        category: "Indoor Plant",
        description: "Compact palm with delicate, feathery fronds giving a tropical vibe.",
        price: 379,
        rating: 4.7,
        sunlight: "Medium indirect to low light",
        watering: "Once every 7 days",
        height: "2 – 4 feet",
        potSize: "6 – 8 inches",
        careLevel: "Easy",
        suitablePlace: "Study room, side tables, or cozy reading nooks",
        careInstructions: "Mist foliage occasionally to maintain optimal humidity.",
        plantType: "Indoor Palm",
        benefits: [
            "Tolerates low-light conditions extremely well.",
            "Provides a classic, elegant tropical feel.",
            "Safe for pets (non-toxic).",
            "Slow-growing and neat, ideal for smaller spaces or tabletops.",
            "Thrives on infrequent watering.",
            "Effective air purifier for filtering common indoor pollutants.",
            "Compact size makes it suitable for apartments and offices.",
            "A resilient and low-maintenance indoor palm."
        ]
    },

    // 2. Outdoor Plants
    {
        name: "Bougainvillea",
        category: "Outdoor Plant",
        description: "Hardy climbing shrub with profuse, vibrant magenta paper-like flower bracts.",
        price: 299,
        rating: 4.8,
        sunlight: "Full direct sunlight (6+ hours)",
        watering: "Every 3–4 days (when dry)",
        height: "4 – 8 feet",
        potSize: "10 – 14 inches",
        careLevel: "Easy",
        suitablePlace: "Sunny balcony, terrace garden, or entrance gate",
        careInstructions: "Less watering triggers more prolific blooming.",
        plantType: "Climbing Flowering Shrub",
        benefits: [
            "Intense and prolific flowering, available in various colors.",
            "Excellent for heat tolerance and can handle full direct sun.",
            "Highly drought tolerant once established.",
            "Fast-growing vining habit, good for covering trellises, fences, or pergolas.",
            "Can be pruned into a shrub or left to trail.",
            "Low maintenance and requires little fertilization.",
            "Provides privacy screens or vertical interest.",
            "Generally resistant to pests and diseases."
        ]
    },
    {
        name: "Jade Plant (Crassula ovata)",
        category: "Outdoor Plant",
        description: "Compact succulent with plump, glossy, coin-shaped jade-green leaves.",
        price: 349,
        rating: 4.8,
        sunlight: "4–6 hours of direct morning sun",
        watering: "Once every 7–10 days",
        height: "1 – 2.5 feet",
        potSize: "6 – 8 inches",
        careLevel: "Easy",
        suitablePlace: "Sunny window sills, patio tables, or balcony railings",
        careInstructions: "Ensure well-draining sandy soil to prevent root decay.",
        plantType: "Crassula Ovata Succulent",
        benefits: [
            "Thrives in full sun and requires very little water.",
            "Very beginner-friendly and requires little care.",
            "Slow-growing, making it suitable for contained pots.",
            "Thick, glossy leaves provide unique texture.",
            "In some cultures, it is believed to bring good luck and friendship.",
            "Highly drought resistant.",
            "Easy to propagate from leaf cuttings.",
            "Adapts well to various soil types, provided they drain well."
        ]
    },
    {
        name: "Outdoor Palm",
        category: "Outdoor Plant",
        description: "Resilient palm with dense, arching green fan fronds.",
        price: 549,
        rating: 4.7,
        sunlight: "Full sun to partial shade",
        watering: "2–3 times a week",
        height: "4 – 7 feet",
        potSize: "12 – 16 inches",
        careLevel: "Easy",
        suitablePlace: "Porch entrance, terrace corners, or garden pathways",
        careInstructions: "Feed organic compost every 3 months for rich green leaves.",
        plantType: "Tropical Palm",
        benefits: [
            "Provides a direct, classic tropical landscape feel.",
            "Fast-growing and provides excellent structural interest.",
            "Adaptable to full sun conditions.",
            "Generally pest and disease resistant.",
            "Provides natural shade as it matures.",
            "Tolerant of a range of outdoor temperature fluctuations.",
            "Requires moderate watering once established.",
            "Adds height and scale to an outdoor landscape."
        ]
    },
    {
        name: "Cycas (Sago Palm)",
        category: "Outdoor Plant",
        description: "Ancient ornamental plant with a sturdy trunk and symmetrical feather fronds.",
        price: 599,
        rating: 4.9,
        sunlight: "Full sun to bright partial shade",
        watering: "Once a week",
        height: "2 – 4 feet",
        potSize: "10 – 12 inches",
        careLevel: "Moderate",
        suitablePlace: "Front courtyard, patio entrance, or outdoor landscaping",
        careInstructions: "Water at the base, avoiding splashing water into the crown.",
        plantType: "Ornamental Cycad / Palm",
        benefits: [
            "Classic and elegant symmetrical form makes a bold structural statement.",
            "Extremely slow-growing, maintaining its neat appearance for years.",
            "Tolerates full sun to partial shade conditions.",
            "Requires very little watering.",
            "Very low maintenance and long-lived plant.",
            "Unique botanical texture adds diversity to any landscape.",
            "Once mature, it is extremely drought resistant.",
            "Can be grown both in pots and in the ground."
        ]
    },
    {
        name: "Dragon Tree (Dracaena marginata)",
        category: "Outdoor Plant",
        description: "Slender structural trunk crowned with narrow, red-tinted upright leaves.",
        price: 469,
        rating: 4.6,
        sunlight: "Bright indirect sun to mild direct morning light",
        watering: "Once every 8–10 days",
        height: "3 – 6 feet",
        potSize: "8 – 10 inches",
        careLevel: "Easy",
        suitablePlace: "Shaded balcony, verandas, or patio borders",
        careInstructions: "Let the top 50% of the soil dry completely before re-watering.",
        plantType: "Outdoor Structural Plant",
        benefits: [
            "Striking architectural form with narrow, arching leaves.",
            "Leaves often feature distinctive red margins, adding color.",
            "Tolerates low-water conditions.",
            "Adapts well to both full sun and partial shade.",
            "Low maintenance plant once established.",
            "The unique trunk development adds vertical interest.",
            "Effective at filtering some air pollutants.",
            "Very resilient to general neglect."
        ]
    },
    {
        name: "Ponytail Palm (Beaucarnea recurvata)",
        category: "Outdoor Plant",
        description: "Unique bulbous base with long, fountain-like cascading leaves.",
        price: 499,
        rating: 4.8,
        sunlight: "Full direct sun to bright light",
        watering: "Once every 10–14 days",
        height: "2 – 4 feet",
        potSize: "8 – 10 inches",
        careLevel: "Very Easy",
        suitablePlace: "Sunny terrace, veranda edges, or main entrance",
        careInstructions: "The swollen base stores water; avoid over-saturating the soil.",
        plantType: "Succulent Tree / Palm",
        benefits: [
            "Whimsical and highly conversational look with its bulbous base and 'ponytail' leaves.",
            "Extremely drought tolerant (it stores water in its trunk base).",
            "Highly unique visual focal point for patios and outdoor gardens.",
            "Slow-growing and retains its contained size well.",
            "Prefers full sun but tolerates bright light.",
            "Very low maintenance; thrives on being left alone.",
            "Easy to handle and relatively neat.",
            "Adapts easily to growing in containers."
        ]
    },
    {
        name: "Aloe Arborescens",
        category: "Outdoor Plant",
        description: "Tree-like succulent producing architectural spiky grey-green rosettes.",
        price: 329,
        rating: 4.5,
        sunlight: "Full sun",
        watering: "Once every 10 days",
        height: "2 – 4 feet",
        potSize: "8 – 10 inches",
        careLevel: "Very Easy",
        suitablePlace: "Sunny balconies, rock gardens, or terrace corners",
        careInstructions: "Plant in well-aerated cactus/succulent soil mix.",
        plantType: "Tree Succulent",
        benefits: [
            "Exceptional drought and heat tolerance.",
            "Thrives in poor, well-draining soils.",
            "Bold, structural rosettes provide strong landscape interest.",
            "Requires minimal care and rarely gets pests.",
            "Unique botanical patterns and textures.",
            "Slow-growing and retains neat form.",
            "Provides nectar for pollinators (like hummingbirds) when in bloom.",
            "Ideal for xeriscaping or rock gardens."
        ]
    },
    {
        name: "Ficus",
        category: "Outdoor Plant",
        description: "Dense bushy shrub with glossy foliage, perfect for topiary shaping.",
        price: 399,
        rating: 4.7,
        sunlight: "4–6 hours direct sunlight",
        watering: "2 times a week",
        height: "3 – 6 feet",
        potSize: "10 – 12 inches",
        careLevel: "Moderate",
        suitablePlace: "Garden borders, terrace edges, or open balconies",
        careInstructions: "Prune regularly to maintain desired shape and density.",
        plantType: "Evergreen Shrub / Tree",
        benefits: [
            "Fast-growing for quick landscape filling.",
            "Resilient to heavy pruning, ideal for hedges and topiary.",
            "Adapts to full sun and tolerates a wide range of soils.",
            "Provides excellent natural screening and privacy.",
            "Glossy green leaves offer lush evergreen coverage.",
            "Moderately drought-tolerant once established.",
            "Provides habitats and food for birds.",
            "Extremely durable and long-lived outdoor tree."
        ]
    },

    // 3. Flowering Plants
    {
        name: "Rose Plant",
        category: "Flowering Plant",
        description: "Classic flowering shrub bearing fragrant, multi-petaled red blossoms.",
        price: 279,
        rating: 4.8,
        sunlight: "5–6 hours direct sunlight",
        watering: "Daily or every alternate day",
        height: "2 – 3 feet",
        potSize: "8 – 10 inches",
        careLevel: "Moderate",
        suitablePlace: "Sunny terrace, balcony planters, or flower beds",
        careInstructions: "Deadhead faded blooms regularly to encourage fresh buds.",
        plantType: "Flowering Shrub",
        benefits: [
            "Intensely fragrant flowers in many diverse scents.",
            "Iconic and beautiful blooms suitable for bouquets.",
            "Provides significant color and visual impact.",
            "Encourages pollinators like bees and butterflies to the garden.",
            "Versatile with many forms (climbing, shrub, dwarf).",
            "Can be grown both in pots and in the garden.",
            "Repeat blooming season provides flowers for months.",
            "Rose hips can be used for culinary and tea purposes."
        ]
    },
    {
        name: "Hibiscus Plant",
        category: "Flowering Plant",
        description: "Evergreen shrub blooming with large, vibrant tropical red flowers.",
        price: 249,
        rating: 4.8,
        sunlight: "6+ hours full sunlight",
        watering: "Daily during hot weather",
        height: "3 – 5 feet",
        potSize: "10 – 12 inches",
        careLevel: "Easy",
        suitablePlace: "Terrace garden, open balconies, or courtyard",
        careInstructions: "Spray neem oil solution monthly to keep aphids away.",
        plantType: "Tropical Flowering Shrub",
        benefits: [
            "Large, dramatic tropical flowers with iconic stigmas.",
            "Extremely heat tolerant and thrives in full sun.",
            "Long and prolific flowering season.",
            "Attracts butterflies, hummingbirds, and other pollinators.",
            "Available in a wide spectrum of colors from white to deep red.",
            "Fast-growing vining or shrubby habit.",
            "Easy to prune for shape.",
            "Resilient and durable once established."
        ]
    },
    {
        name: "Jasmine",
        category: "Flowering Plant",
        description: "Fragrant climbing shrub with star-shaped, pure white blossoms.",
        price: 229,
        rating: 4.9,
        sunlight: "5–6 hours of direct sunlight",
        watering: "Every 1–2 days",
        height: "2 – 4 feet",
        potSize: "8 – 10 inches",
        careLevel: "Easy",
        suitablePlace: "Balcony trellises, sunny verandas, or front gardens",
        careInstructions: "Add bone meal or organic manure monthly for heavy fragrance.",
        plantType: "Climbing Flowering Shrub",
        benefits: [
            "Powerful and pleasant natural fragrance, widely cherished.",
            "Fast-growing, climbing habit is ideal for arbors and fences.",
            "Intensely fragrant blooms attract night-pollinating insects.",
            "Provides lush, dark green foliage throughout the year.",
            "Blooms prolifically in bright direct or indirect sun.",
            "Can be grown in pots or in the ground.",
            "Fragrant flowers can be used for garlands and cultural decor.",
            "Relatively low maintenance and durable."
        ]
    },
    {
        name: "Marigold",
        category: "Flowering Plant",
        description: "Cheerful, fast-blooming plant loaded with golden orange pom-pom flowers.",
        price: 149,
        rating: 4.6,
        sunlight: "Full direct sunlight",
        watering: "Every 2 days",
        height: "1 – 2 feet",
        potSize: "6 – 8 inches",
        careLevel: "Very Easy",
        suitablePlace: "Sunny window sills, balcony pots, or entryways",
        careInstructions: "Pinch off apical tips early on to induce bushier growth.",
        plantType: "Annual Flowering Plant",
        benefits: [
            "Prolific and continuous blooms throughout the season.",
            "Extremely heat tolerant.",
            "Naturally repels common garden pests like nematodes.",
            "Attracts beneficial insects to the garden.",
            "Exceptionally easy to grow from seeds, ideal for beginners.",
            "Flowers provide vibrant colors in yellow, orange, and red.",
            "Petals can sometimes be used in organic dyes.",
            "Thrives in various soil types as long as they are well-draining."
        ]
    },
    {
        name: "Ixora",
        category: "Flowering Plant",
        description: "Dense shrub bearing compact spheres of vivid scarlet blooms.",
        price: 269,
        rating: 4.7,
        sunlight: "Bright direct to partial sunlight",
        watering: "2–3 times a week",
        height: "2 – 3.5 feet",
        potSize: "8 – 10 inches",
        careLevel: "Easy",
        suitablePlace: "Terrace borders, garden beds, or patio pots",
        careInstructions: "Prefers slightly acidic, moist soil.",
        plantType: "Evergreen Flowering Shrub",
        benefits: [
            "Dense, spherical clusters of small, colorful flowers.",
            "Prolific flowering throughout the warm season.",
            "Evergreen shrub provides year-round foliage.",
            "Attracts butterflies, bees, and hummingbirds.",
            "Thrives in full sun or bright partial shade.",
            "Low maintenance once established.",
            "Available in multiple colors including red, orange, and pink.",
            "Can be pruned and shaped easily."
        ]
    },
    {
        name: "Petunia",
        category: "Flowering Plant",
        description: "Trailing plant with trumpet-shaped, vibrant multi-colored blooms.",
        price: 179,
        rating: 4.7,
        sunlight: "5–6 hours direct sunlight",
        watering: "Every 2 days (water base only)",
        height: "0.8 – 1.2 feet (spreads wide)",
        potSize: "6 – 8 inches (hanging planter)",
        careLevel: "Moderate",
        suitablePlace: "Hanging planters, balcony ledge boxes",
        careInstructions: "Keep water off petals to avoid fungal spots.",
        plantType: "Trailing Flowering Annual",
        benefits: [
            "Continuous and heavy flowering, available in a vast array of colors and patterns.",
            "Unique trumpet-shaped flowers are iconic.",
            "Spreading and trailing habit ideal for hanging baskets and window boxes.",
            "Thrives in bright, full sun conditions.",
            "Fast-growing for immediate visual impact.",
            "Moderate water needs.",
            "Attracts butterflies, hummingbirds, and other pollinators.",
            "Generally easy to grow and maintain in pots."
        ]
    },
    {
        name: "Geranium",
        category: "Flowering Plant",
        description: "Sturdy plant with scalloped leaves and bright clusters of pink blossoms.",
        price: 289,
        rating: 4.6,
        sunlight: "4–6 hours bright morning sun",
        watering: "When the top 1 inch of soil is dry",
        height: "1 – 2 feet",
        potSize: "6 – 8 inches",
        careLevel: "Easy",
        suitablePlace: "Balcony railings, window boxes, or porch tables",
        careInstructions: "Allow soil to dry out between waterings to prevent root rot.",
        plantType: "Perennial Flowering Shrub",
        benefits: [
            "Prolific and distinct spherical clusters of flowers.",
            "Extremely heat and drought tolerant.",
            "Tolerates full sun to bright partial shade.",
            "Available in multiple forms (zonal, ivy-leaf, scented-leaf).",
            "Fast-growing and provides lush foliage.",
            "Ideal for hanging baskets and containers.",
            "Leaves often have unique, varied fragrances (like lemon or mint).",
            "Generally resistant to pests and diseases."
        ]
    },
    {
        name: "Chrysanthemum",
        category: "Flowering Plant",
        description: "Showy seasonal plant covered with dense, multi-layered petals.",
        price: 239,
        rating: 4.8,
        sunlight: "Full sun to bright indirect light",
        watering: "Every 2 days",
        height: "1 – 1.5 feet",
        potSize: "6 – 8 inches",
        careLevel: "Moderate",
        suitablePlace: "Sunny steps, veranda displays, or patio tables",
        careInstructions: "Keep soil evenly moist while blooming.",
        plantType: "Herbaceous Perennial Flowering",
        benefits: [
            "Exceptionally dense flowering, available in intricate shapes.",
            "Iconic flower for fall color.",
            "Provides abundant nectar for late-season pollinators.",
            "Long-lasting blooms both on the plant and in bouquets.",
            "Thrives in cool weather conditions.",
            "Wide range of diverse flower shapes and colors.",
            "Relatively easy to grow and durable.",
            "Encourages general pollinator activity."
        ]
    },

    // 4. Medicinal Plants
    {
        name: "Aloe Vera",
        category: "Medicinal Plant",
        description: "Thick, fleshy succulent loaded with soothing, nutrient-rich clear gel.",
        price: 199,
        rating: 4.9,
        sunlight: "4–6 hours bright indirect to mild direct sun",
        watering: "Once every 10–14 days",
        height: "1 – 2 feet",
        potSize: "6 – 8 inches",
        careLevel: "Very Easy",
        suitablePlace: "Kitchen window sill, balcony, or patio",
        careInstructions: "Use shallow, wide pots with good drainage holes.",
        plantType: "Medicinal Succulent",
        benefits: [
            "Thrives on neglect and requires very little watering.",
            "Highly versatile gel useful for soothing minor skin irritations.",
            "Effective air purifier, especially for filtering formaldehyde.",
            "Increases indoor humidity levels.",
            "Requires bright but indirect sunlight.",
            "Compact size, good for window sills.",
            "Easy to propagate from 'pups' (offsets).",
            "Resilient and durable."
        ]
    },
    {
        name: "Tulsi (Holy Basil)",
        category: "Medicinal Plant",
        description: "Revered aromatic herb known for its purifying and immunity-boosting properties.",
        price: 149,
        rating: 5.0,
        sunlight: "4–6 hours direct morning sun",
        watering: "Daily in small amounts",
        height: "1.5 – 3 feet",
        potSize: "8 – 10 inches",
        careLevel: "Easy",
        suitablePlace: "Balcony, puja space, or courtyard",
        careInstructions: "Pinch off inflorescences (manjari) to prolong vegetative vitality.",
        plantType: "Aromatic Medicinal Herb",
        benefits: [
            "High medicinal value, used for immune support and digestion.",
            "Intensely aromatic, adding a unique natural scent.",
            "Revered for purifying the surrounding environment.",
            "Natural insect repellent.",
            "Thrives on minimal water and bright light.",
            "Considered sacred and brings positive energy to some homes.",
            "Encourages general respiratory health.",
            "Fast-growing, resilient herb."
        ]
    },
    {
        name: "Mint (Pudina)",
        category: "Medicinal Plant",
        description: "Fast-spreading culinary herb with refreshingly cool, scented leaves.",
        price: 129,
        rating: 4.8,
        sunlight: "Partial sun to bright indirect light",
        watering: "Daily (keep soil moist)",
        height: "0.5 – 1 foot",
        potSize: "6 – 8 inches (wide, shallow container)",
        careLevel: "Very Easy",
        suitablePlace: "Kitchen windowsill or semi-shaded balcony",
        careInstructions: "Harvest stem tips frequently to promote lateral bushiness.",
        plantType: "Aromatic Herb (Medicinal)",
        benefits: [
            "Very fast-spreading and prolific growth.",
            "Refreshing, instantly recognizable fragrance.",
            "Fresh flavoring for culinary use.",
            "Thrives in semi-shade to partial sun.",
            "Low water requirement.",
            "Natural insect repellent for some common pests.",
            "Easy to propagate from stem cuttings.",
            "Tolerates moist soil and provides quick greenery."
        ]
    },
    {
        name: "Lemongrass",
        category: "Medicinal Plant",
        description: "Tall, tufted ornamental grass carrying a sharp, citrusy fragrance.",
        price: 189,
        rating: 4.7,
        sunlight: "Full direct sunlight",
        watering: "2–3 times a week",
        height: "2 – 4 feet",
        potSize: "8 – 10 inches",
        careLevel: "Easy",
        suitablePlace: "Sunny terrace or garden border",
        careInstructions: "Harvest outer stalks from the base.",
        plantType: "Aromatic Grass (Medicinal)",
        benefits: [
            "Distinct citrus scent.",
            "Natural mosquito and fly repellent.",
            "Fresh flavoring for culinary use (especially in teas and soups).",
            "Tolerates direct, full sun.",
            "Moderately drought-tolerant once established.",
            "Fast-growing and resilient.",
            "Can be used as a fragrant indoor plant.",
            "Easy to propagate by division."
        ]
    },
    {
        name: "Curry Leaf Plant",
        category: "Medicinal Plant",
        description: "Essential aromatic herb prized for fresh culinary seasoning.",
        price: 199,
        rating: 4.9,
        sunlight: "5–6 hours direct sunlight",
        watering: "Every 2 days",
        height: "2 – 4 feet",
        potSize: "8 – 12 inches",
        careLevel: "Moderate",
        suitablePlace: "Sunny terrace, kitchen balcony, or backyard",
        careInstructions: "Feed sour buttermilk or Epsom salt once a month to boost growth.",
        plantType: "Aromatic Shrub / Tree (Medicinal)",
        benefits: [
            "High culinary value, widely used in various Indian cuisines.",
            "Distinct, pleasant aroma adds a unique fragrance to dishes.",
            "Easy to care for and beginner-friendly.",
            "Thrives on minimal watering once established.",
            "Adapts well to full sun or partial shade.",
            "Moderately fast-growing, evergreen tree.",
            "Naturally repellent to some insects.",
            "Durable and long-lived once established."
        ]
    },
    {
        name: "Ginger Plant",
        category: "Medicinal Plant",
        description: "Slender reed-like herb grown for its spicy, aromatic underground rhizomes.",
        price: 169,
        rating: 4.6,
        sunlight: "Partial shade / filtered sunlight",
        watering: "2–3 times a week",
        height: "2 – 3 feet",
        potSize: "10 – 12 inches (wide pot)",
        careLevel: "Easy",
        suitablePlace: "Semi-shaded balcony or patio corner",
        careInstructions: "Keep soil loose and rich with organic manure.",
        plantType: "Rhizomatous Herb (Medicinal)",
        benefits: [
            "High culinary and medicinal value.",
            "Instantly recognizable, refreshing spicy fragrance.",
            "Fast-growing under the right conditions.",
            "Tolerates minimal water once established.",
            "Prefers partial shade, making it adaptable.",
            "The unique botanical texture adds interest.",
            "Easy to propagate from fresh ginger rhizomes.",
            "Resilient and durable."
        ]
    },
    {
        name: "Turmeric Plant",
        category: "Medicinal Plant",
        description: "Broad-leaved tropical plant with golden, healing rhizomes.",
        price: 189,
        rating: 4.7,
        sunlight: "Partial to full sun",
        watering: "2–3 times a week",
        height: "2 – 3.5 feet",
        potSize: "10 – 14 inches",
        careLevel: "Easy",
        suitablePlace: "Sunny terrace or backyard bed",
        careInstructions: "Mulch well to retain root moisture and soil coolness.",
        plantType: "Rhizomatous Herb (Medicinal)",
        benefits: [
            "Powerful medicinal value, used for its antioxidant properties.",
            "Aromatic, adding a unique natural scent.",
            "Fast-growing, providing lush greenery quickly.",
            "Thrives on minimal watering once established.",
            "Tolerates a range of light, from semi-shade to full sun.",
            "Leaves can also be used in culinary practices.",
            "The unique texture adds diversity to a medicinal garden.",
            "Resilient and durable."
        ]
    },
    {
        name: "Brahmi",
        category: "Medicinal Plant",
        description: "Low-creeping succulent herb renowned in traditional medicine for cognitive wellness.",
        price: 179,
        rating: 4.8,
        sunlight: "Partial sun to bright indirect light",
        watering: "Daily (requires constantly moist soil)",
        height: "0.3 – 0.6 feet (trailing mat)",
        potSize: "6 – 8 inches (shallow tray or pot)",
        careLevel: "Easy",
        suitablePlace: "Shaded balcony, windowsill, or near water features",
        careInstructions: "Never let the soil dry out completely.",
        plantType: "Creeping Herb (Medicinal)",
        benefits: [
            "Highly effective creeping plant for ground cover or baskets.",
            "Thrives on regular and consistent watering.",
            "High medicinal value, used for cognitive function in traditional medicine.",
            "Relatively low maintenance once established.",
            "Slow-growing and neat, ideal for contained areas.",
            "Safe to touch and easy to propagate from cuttings.",
            "Tolerates various light conditions from low to indirect.",
            "Low-growing nature makes it suitable for edges and containers."
        ]
    }
];

function normalizeName(str) {
    return str.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");
}

function generatePlantId(name) {
    return name
        .toLowerCase()
        .replace(/\(.*?\)/g, "")
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function runComparison() {
    const existingPlants = db.prepare("SELECT * FROM plants").all();
    console.log(`\n========================================`);
    console.log(`🌿 EXISTING PLANTS IN DATABASE (${existingPlants.length} total):`);
    console.log(`========================================`);
    existingPlants.forEach((p, idx) => {
        console.log(`${idx + 1}. [${p.id}] "${p.name}" (${p.category}) -> Image: "${p.image}"`);
    });

    console.log(`\n========================================`);
    console.log(`📋 COMPARING WITH DOCUMENT (${documentPlants.length} plants):`);
    console.log(`========================================`);

    const toInsert = [];
    const preserved = [];

    documentPlants.forEach((docPlant) => {
        const docNorm = normalizeName(docPlant.name);
        
        // Find existing match by normalized name or id
        const match = existingPlants.find((dbP) => {
            const dbNorm = normalizeName(dbP.name);
            const dbIdNorm = dbP.id.replace(/[^a-z0-9]/g, "");
            return (
                dbNorm === docNorm ||
                dbNorm.includes(docNorm) ||
                docNorm.includes(dbNorm) ||
                dbIdNorm.includes(docNorm) ||
                docNorm.includes(dbIdNorm)
            );
        });

        if (match) {
            preserved.push({
                docName: docPlant.name,
                dbId: match.id,
                dbName: match.name,
                hasImage: Boolean(match.image && match.image.trim() !== ""),
                imagePath: match.image
            });
        } else {
            const newId = generatePlantId(docPlant.name);
            toInsert.push({
                ...docPlant,
                id: newId
            });
        }
    });

    console.log(`\n✅ PRESERVED / ALREADY EXISTING PLANTS (${preserved.length}):`);
    preserved.forEach((p, idx) => {
        console.log(`   ${idx + 1}. Document: "${p.docName}" ==> Matches DB Plant ID: "${p.dbId}" ("${p.dbName}") | Image: "${p.imagePath}" [PRESERVED - UNTOUCHED]`);
    });

    console.log(`\n➕ NEW PLANTS TO BE ADDED (${toInsert.length}):`);
    toInsert.forEach((p, idx) => {
        console.log(`   ${idx + 1}. ID: "${p.id}" | Name: "${p.name}" | Category: "${p.category}" | Price: ₹${p.price} | Image: "" (ready for upload)`);
    });

    return { preserved, toInsert };
}

if (require.main === module) {
    const { preserved, toInsert } = runComparison();
    if (process.argv.includes("--apply")) {
        console.log(`\n🚀 APPLYING SAFE INSERTION OF ${toInsert.length} NEW PLANTS...`);
        const insertStmt = db.prepare(`
            INSERT INTO plants (
                id, name, category, price, rating, image, topViewImage, description,
                watering, sunlight, careInstructions, plantType, suitablePlace,
                height, potSize, careLevel, benefits, isPublished, createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const now = new Date().toISOString();
        let addedCount = 0;

        for (const p of toInsert) {
            insertStmt.run(
                p.id,
                p.name,
                p.category,
                p.price,
                p.rating,
                "", // empty image ready for upload later
                "", // empty top view image
                p.description,
                p.watering,
                p.sunlight,
                p.careInstructions,
                p.plantType,
                p.suitablePlace,
                p.height,
                p.potSize,
                p.careLevel,
                JSON.stringify(p.benefits),
                1, // isPublished = 1
                now,
                now
            );
            addedCount++;
        }

        console.log(`🎉 Successfully added ${addedCount} new plants to greenleaf.db without touching any existing plants!`);
        const total = db.prepare("SELECT COUNT(*) as count FROM plants").get().count;
        console.log(`🌿 Total plants in database now: ${total}`);
    }
}

module.exports = { documentPlants, runComparison };
