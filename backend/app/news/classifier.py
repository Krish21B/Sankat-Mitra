
import re
import unicodedata


# =========================================================
# ENGLISH DISASTER KEYWORDS
# =========================================================

DISASTER_KEYWORDS = {
    "Tsunami": [
        "tsunami",
    ],
    "Avalanche": [
        "avalanche",
        "snow slide",
    ],
    "Thunderstorm": [
        "severe thunderstorm",
        "thunderstorm",
        "lightning strike",
        "lightning strikes",
        "lightning",
        "hailstorm",
        "hail storm",
    ],
    "Heavy Snow": [
        "heavy snow",
        "heavy snowfall",
        "snowstorm",
        "blizzard",
        "snowbound",
        "snowfall warning",
        "snow chokes",
    ],
    "Fog": [
        "dense fog",
        "very dense fog",
        "thick fog",
        "fog warning",
    ],
    "Cold Wave": [
        "cold wave",
        "severe cold",
        "extreme cold",
        "cold conditions",
    ],
    "Flood": [
        "flood",
        "floods",
        "flooding",
        "inundation",
        "waterlogging",
        "river overflow",
        "flash flood",
        "flash floods",
        "riverine flood",
        "urban flooding",
        "dam overflow",
        'flowing above danger level',
    ],
    "Cyclone": [
        "cyclone",
        "tropical storm",
        "cyclonic",
        "storm surge",
        "severe cyclonic storm",
        "deep depression",
    ],
    "Earthquake": [
        "earthquake",
        "earthquakes",
        "seismic",
        "tremor",
        "tremors",
        "richter",
        "aftershock",
        "aftershocks",
    ],
    "Landslide": [
        "landslide",
        "landslides",
        "mudslide",
        "mudslides",
        "rockslide",
        "rockslides",
        "debris flow",
        "slope failure",
    ],
    "Heavy Rain": [
        "heavy rain",
        "heavy rains",
        "heavy rainfall",
        "extremely heavy rainfall",
        "very heavy rainfall",
        "extreme rainfall",
        "rainfall warning",
        "cloudburst",
        "cloudbursts",
        "torrential rain",
        "torrential rains",
        "incessant rain",
        "incessant rains",
        "extreme rain",
    ],
    "Drought": [
        "drought",
        "droughts",
        "dry spell",
        "dry spells",
        "water scarcity",
        "rainfall deficit",
    ],
    "Heatwave": [
        "heatwave",
        "heatwaves",
        "heat wave",
        "heat waves",
        "extreme heat",
        "heat stress",
        'feels like temperature',
    ],
    "Wildfire": [
        "wildfire",
        "wildfires",
        "forest fire",
        "forest fires",
        "bushfire",
        "bushfires",
        "vegetation fire",
    ],

    # Specific industrial and human-made incidents.
    # Generic rescue and relief terminology is deliberately
    # excluded from this category.
    "Industrial Accident": [
        "mine blast",
        "coal mine blast",
        "mine explosion",
        "coal mine explosion",
        "mine collapse",
        "mine accident",
        "mining accident",
        "industrial accident",
        "industrial disaster",
        "factory explosion",
        "factory blast",
        "factory fire",
        "chemical leak",
        "chemical leakage",
        "chemical spill",
        "toxic gas leak",
        "gas leak",
        "building collapse",
        "building collapses",
        "bridge collapse",
        "bridge collapses",
        "structure collapse",
        "structural collapse",
        "dam collapse",
        "stampede",
        "stampedes",
        "major fire",
        "explosion at a factory",
        "explosion in a factory",
        "blast at a factory",
        "blast in a factory",
    ],
    'Aviation Accident': [
        'aircraft crash',
        'airplane crash',
        'plane crash',
        'aviation accident',
        'aviation disaster',
    ],
}


# =========================================================
# BENGALI AND HINDI DISASTER KEYWORDS
# =========================================================

MULTILINGUAL_DISASTER_KEYWORDS = {
    "bn": {
        "Tsunami": [
            "সুনামি",
        ],
        "Avalanche": [
            "তুষারধস",
        ],
        "Thunderstorm": [
            "বজ্রঝড়",
            "বজ্রপাত",
            "শিলাবৃষ্টি",
        ],
        "Heavy Snow": [
            "ভারী তুষারপাত",
            "তুষারঝড়",
        ],
        "Fog": [
            "ঘন কুয়াশা",
            "ঘন কুয়াশা",
        ],
        "Cold Wave": [
            "শৈত্যপ্রবাহ",
            "প্রচণ্ড ঠান্ডা",
        ],
        "Flood": [
            "বন্যা",
            "প্লাবন",
            "জলমগ্ন",
            "জলাবদ্ধতা",
            "নদীর জল উপচে",
            "হড়পা বান",
            "হড়পা বান",
        ],
        "Cyclone": [
            "ঘূর্ণিঝড়",
            "ঘূর্ণিঝড়",
            "প্রবল ঘূর্ণিঝড়",
            "জলোচ্ছ্বাস",
        ],
        "Earthquake": [
            "ভূমিকম্প",
            "কম্পন",
            "আফটারশক",
        ],
        "Landslide": [
            "ভূমিধস",
            "পাহাড় ধস",
            "পাহাড় ধস",
        ],
        "Heavy Rain": [
            "ভারী বৃষ্টি",
            "প্রবল বৃষ্টি",
            "অতিবৃষ্টি",
            "মেঘভাঙা বৃষ্টি",
            "মুষলধারে বৃষ্টি",
        ],
        "Drought": [
            "খরা",
            "জলসংকট",
            "বৃষ্টির ঘাটতি",
        ],
        "Heatwave": [
            "তাপপ্রবাহ",
            "প্রচণ্ড গরম",
            "তীব্র গরম",
        ],
        "Wildfire": [
            "দাবানল",
            "বনাঞ্চলে আগুন",
            "জঙ্গলে আগুন",
        ],
        "Industrial Accident": [
            "খনি দুর্ঘটনা",
            "খনি ধস",
            "খনিতে ধস",
            "খনিতে বিস্ফোরণ",
            "শিল্প দুর্ঘটনা",
            "ভবন ধস",
            "সেতু ধস",
            "কারখানায় বিস্ফোরণ",
            "কারখানায় বিস্ফোরণ",
            "রাসায়নিক লিক",
            "রাসায়নিক লিক",
            "গ্যাস লিক",
            "পদপিষ্ট",
            "খনি বিপর্যয়",
            "খনি বিপর্যয়ে",
            "খনি বিপর্যয়ে",
            "কয়লা খনি বিপর্যয়",
            "কয়লা খনি বিপর্যয়",
        ],
    },

    "hi": {
        "Tsunami": [
            "सुनामी",
        ],
        "Avalanche": [
            "हिमस्खलन",
        ],
        "Thunderstorm": [
            "आंधी तूफान",
            "आंधी-तूफान",
            "बिजली गिरना",
            "वज्रपात",
            "ओलावृष्टि",
        ],
        "Heavy Snow": [
            "भारी बर्फबारी",
            "हिमपात",
            "बर्फीला तूफान",
        ],
        "Fog": [
            "घना कोहरा",
            "बेहद घना कोहरा",
        ],
        "Cold Wave": [
            "शीतलहर",
            "भीषण ठंड",
            "कड़ाके की ठंड",
        ],
        "Flood": [
            "बाढ़",
            "सैलाब",
            "जलभराव",
            "नदी में उफान",
            "अचानक बाढ़",
        ],
        "Cyclone": [
            "चक्रवात",
            "समुद्री तूफान",
            "भीषण चक्रवाती तूफान",
            "तूफानी लहर",
        ],
        "Earthquake": [
            "भूकंप",
            "भूकम्प",
            "झटके",
            "आफ्टरशॉक",
        ],
        "Landslide": [
            "भूस्खलन",
            "पहाड़ खिसकना",
            "मलबा गिरना",
        ],
        "Heavy Rain": [
            "भारी बारिश",
            "मूसलाधार बारिश",
            "अत्यधिक बारिश",
            "बादल फटना",
            "लगातार बारिश",
        ],
        "Drought": [
            "सूखा",
            "सूखे की स्थिति",
            "पानी की कमी",
            "वर्षा की कमी",
        ],
        "Heatwave": [
            "लू",
            "हीटवेव",
            "भीषण गर्मी",
            "अत्यधिक गर्मी",
        ],
        "Wildfire": [
            "जंगल में आग",
            "वनाग्नि",
            "दावानल",
            "जंगल की आग",
        ],
        "Industrial Accident": [
            "खदान दुर्घटना",
            "खदान ढहना",
            "खदान में विस्फोट",
            "औद्योगिक दुर्घटना",
            "इमारत ढहना",
            "भवन गिरना",
            "पुल ढहना",
            "कारखाने में विस्फोट",
            "रासायनिक रिसाव",
            "गैस रिसाव",
            "भगदड़",
            '\u0916\u0926\u093e\u0928 \u0939\u093e\u0926\u0938\u0947',
            '\u0916\u0926\u093e\u0928 \u092e\u0947\u0902 \u0927\u092e\u093e\u0915\u093e',
            '\u0916\u0926\u093e\u0928 \u092e\u0947\u0902 \u0939\u0941\u090f \u0935\u093f\u0938\u094d\u092b\u094b\u091f',
            '\u0917\u0948\u0938 \u0930\u093f\u0938\u0928\u0947 \u0938\u0947 \u0927\u092e\u093e\u0915\u0947',
        ],
        'Aviation Accident': [
            '\u0935\u093f\u092e\u093e\u0928 \u0939\u093e\u0926\u0938\u093e',
            '\u0935\u093f\u092e\u093e\u0928 \u0939\u093e\u0926\u0938\u0947',
            '\u0935\u093f\u092e\u093e\u0928 \u0915\u094d\u0930\u0948\u0936',
        ],
    },
}


# =========================================================
# GENERAL DISASTER AND ACCIDENT TERMS
# =========================================================

GENERAL_DISASTER_KEYWORDS = [
    "disaster",
    "disaster management",
    "disaster response",
    "relief operation",
    "relief operations",
    "rescue operation",
    "rescue operations",
    "evacuation",
    "emergency response",
    "early warning",
]

MULTILINGUAL_GENERAL_KEYWORDS = {
    "bn": [
        "দুর্যোগ",
        "দুর্যোগ ব্যবস্থাপনা",
        "উদ্ধার অভিযান",
        "ত্রাণ অভিযান",
        "জরুরি উদ্ধার",
        "সরিয়ে নেওয়া",
        "সরিয়ে নেওয়া",
    ],
    "hi": [
        "आपदा",
        "आपदा प्रबंधन",
        "राहत अभियान",
        "बचाव अभियान",
        "आपातकालीन बचाव",
        "निकासी अभियान",
    ],
}


# =========================================================
# INDIAN STATE AND UNION TERRITORY NAMES
# =========================================================

INDIAN_LOCATIONS = {
    "West Bengal": [
        "West Bengal",
        "Paschimbanga",
        "পশ্চিমবঙ্গ",
        "পশ্চিমবঙ্গে",
        "পশ্চিমবঙ্গের",
        "পশ্চিম বাংলা",
        "पश्चिम बंगाल",
    ],
    "Odisha": [
        "Odisha",
        "Orissa",
        "ଓଡ଼ିଶା",
        "उड़ीसा",
        "ओडिशा",
    ],
    "Andhra Pradesh": [
        "Andhra Pradesh",
        "ఆంధ్రప్రదేశ్",
        "आंध्र प्रदेश",
    ],
    "Tamil Nadu": [
        "Tamil Nadu",
        "தமிழ்நாடு",
        "तमिलनाडु",
    ],
    "Kerala": [
        "Kerala",
        "കേരളം",
        "केरल",
    ],
    "Karnataka": [
        "Karnataka",
        "ಕರ್ನಾಟಕ",
        "कर्नाटक",
    ],
    "Maharashtra": [
        "Maharashtra",
        "महाराष्ट्र",
    ],
    "Gujarat": [
        "Gujarat",
        "ગુજરાત",
        "गुजरात",
    ],
    "Rajasthan": [
        "Rajasthan",
        "राजस्थान",
    ],
    "Uttar Pradesh": [
        "Uttar Pradesh",
        "उत्तर प्रदेश",
    ],
    "Bihar": [
        "Bihar",
        "बिहार",
        "বিহার",
        "বিহারে",
        "বিহারের",
    ],
    "Jharkhand": [
        "Jharkhand",
        "झारखंड",
        "झारखण्ड",
    ],
    "Assam": [
        "Assam",
        "অসম",
        "অসমে",
        "অসমের",
        "অসমীয়া",
        "असम",
    ],
    "Meghalaya": [
        "Meghalaya",
        "मेघालय",
    ],
    "Tripura": [
        "Tripura",
        "ত্রিপুরা",
        "त्रिपुरा",
    ],
    "Manipur": [
        "Manipur",
        "মণিপুর",
        "मणিপুর",
    ],
    "Mizoram": [
        "Mizoram",
        "मिजोरাম",
    ],
    "Nagaland": [
        "Nagaland",
        "नागालैंड",
    ],
    "Arunachal Pradesh": [
        "Arunachal Pradesh",
        "अरुणाचल प्रदेश",
    ],
    "Sikkim": [
        "Sikkim",
        "सिक्किम",
    ],
    "Punjab": [
        "Punjab",
        "ਪੰਜਾਬ",
        "पंजाब",
    ],
    "Haryana": [
        "Haryana",
        "हरियाणा",
    ],
    "Himachal Pradesh": [
        "Himachal Pradesh",
        "हिमाचल प्रदेश",
    ],
    "Uttarakhand": [
        "Uttarakhand",
        "उत्तराखंड",
        "उत्तराखण्ड",
    ],
    "Chhattisgarh": [
        "Chhattisgarh",
        "छत्तीसगढ़",
    ],
    "Madhya Pradesh": [
        "Madhya Pradesh",
        "मध्य प्रदेश",
    ],
    "Telangana": [
        "Telangana",
        "తెలంగాణ",
        "तेलंगाना",
    ],
    "Goa": [
        "Goa",
        "गोवा",
    ],
    "Delhi": [
        "Delhi",
        "दिल्ली",
    ],
    "Jammu and Kashmir": [
        "Jammu and Kashmir",
        "जम्मू और कश्मीर",
        "जम्मू-कश्मीर",
    ],
    "Ladakh": [
        "Ladakh",
        "लद्दाख",
    ],
    "Andaman and Nicobar Islands": [
        "Andaman and Nicobar Islands",
        "Andaman & Nicobar Islands",
    ],
    "Chandigarh": [
        "Chandigarh",
    ],
    "Dadra and Nagar Haveli and Daman and Diu": [
        "Dadra and Nagar Haveli and Daman and Diu",
        "Dadra & Nagar Haveli and Daman & Diu",
        "Dadra and Nagar Haveli",
        "Daman and Diu",
    ],
    "Lakshadweep": [
        "Lakshadweep",
        "Lakshadweep Islands",
    ],
    "Puducherry": [
        "Puducherry",
        "Pondicherry",
    ],
}


# =========================================================
# LANGUAGE DETECTION
# =========================================================

SCRIPT_RANGES = {
    "bn": (0x0980, 0x09FF),
    "hi": (0x0900, 0x097F),
    "or": (0x0B00, 0x0B7F),
    "ta": (0x0B80, 0x0BFF),
    "te": (0x0C00, 0x0C7F),
    "kn": (0x0C80, 0x0CFF),
    "ml": (0x0D00, 0x0D7F),
    "gu": (0x0A80, 0x0AFF),
    "pa": (0x0A00, 0x0A7F),
}


def detect_language(value: str) -> str:
    """
    Lightweight script-based language detection.

    This function identifies scripts, not reliably individual
    languages when multiple languages share a script.

    Bengali and Assamese share a script.
    Hindi, Marathi, Sanskrit, Dogri and Maithili use Devanagari.

    Do not treat this function as a substitute for IndicLID.
    """

    text = value or ""

    counts = {
        language: 0
        for language in SCRIPT_RANGES
    }

    for character in text:
        codepoint = ord(character)

        for language, (start, end) in SCRIPT_RANGES.items():
            if start <= codepoint <= end:
                counts[language] += 1
                break

    detected = max(counts, key=counts.get)

    if counts[detected] > 0:
        return detected

    if any(
        0x0600 <= ord(character) <= 0x06FF
        for character in text
    ):
        return "ur"

    if any(
        character.isalpha()
        and ord(character) < 128
        for character in text
    ):
        return "en"

    return "und"


# =========================================================
# TEXT NORMALIZATION
# =========================================================

def normalize_text(value: str) -> str:
    """
    Normalize text for keyword matching.

    NFC normalization preserves canonical equivalence.
    HTML-like tags are removed.
    Whitespace is collapsed.
    Case folding supports case-insensitive matching.
    """

    value = value or ""

    value = unicodedata.normalize("NFC", value)

    value = re.sub(
        r"<[^>]+>",
        " ",
        value,
    )

    value = re.sub(
        r"\s+",
        " ",
        value,
    )

    return value.strip().casefold()


# =========================================================
# UNICODE-AWARE WORD BOUNDARIES
# =========================================================

def _is_word_character(character: str) -> bool:
    """
    Return True for Unicode letters, combining marks,
    numbers and underscore.

    Including Unicode category M is important for Indic scripts,
    where vowel signs and other combining marks may follow letters.
    """

    if not character:
        return False

    category = unicodedata.category(character)

    return (
        category.startswith("L")
        or category.startswith("M")
        or category.startswith("N")
        or character == "_"
    )


def contains_keyword(text: str, keyword: str) -> bool:
    """
    Match a complete keyword or phrase.

    Uses explicit Unicode-aware boundary checks instead of
    regex \\w boundaries, which can mishandle combining marks
    in Indic scripts.

    Examples:
        'heavy rain' does not match 'heavy rainfall'
        unless the latter is separately configured.
        'flood' does not match 'floodlight'.
        Indic combining marks remain part of their word.
    """

    normalized_text = normalize_text(text)
    normalized_keyword = normalize_text(keyword)

    if not normalized_text or not normalized_keyword:
        return False

    start_position = 0

    while True:
        match_position = normalized_text.find(
            normalized_keyword,
            start_position,
        )

        if match_position == -1:
            return False

        match_end = match_position + len(normalized_keyword)

        left_boundary_valid = (
            match_position == 0
            or not _is_word_character(
                normalized_text[match_position - 1]
            )
        )

        right_boundary_valid = (
            match_end == len(normalized_text)
            or not _is_word_character(
                normalized_text[match_end]
            )
        )

        if left_boundary_valid and right_boundary_valid:
            return True

        start_position = match_position + 1



def _contains_category_keyword(
    text: str,
    category: str,
    keyword: str,
) -> bool:
    """
    Match disaster keywords while excluding drought-prone
    vulnerability descriptions from drought-event evidence.
    """

    normalized = normalize_text(text)

    if (
        category == "Drought"
        and normalize_text(keyword) in ("drought", "droughts")
    ):
        normalized = re.sub(
            r"\bdroughts?[- ]prone\b",
            " ",
            normalized,
        )

    return contains_keyword(normalized, keyword)


# =========================================================
# KEYWORD DICTIONARY ACCESS
# =========================================================

def get_all_disaster_keywords():
    """
    Return all supported specific disaster dictionaries.
    """

    dictionaries = [DISASTER_KEYWORDS]

    dictionaries.extend(
        MULTILINGUAL_DISASTER_KEYWORDS.values()
    )

    return dictionaries


# =========================================================
# SHARED DISASTER CLASSIFICATION ENGINE
# =========================================================

def _find_disaster_category(
    title: str,
    summary: str = "",
) -> str | None:
    """
    Find a disaster category while filtering incidental mentions.

    Strong headline matches are accepted.
    Summary-only matches require repeated evidence or multiple
    distinct disaster keywords.
    Explicit general-news digests are excluded.
    """

    title_text = normalize_text(title or "")
    summary_text = normalize_text(summary or "")

    if not title_text and not summary_text:
        return None

    digest_markers = (
        "\u092e\u0949\u0930\u094d\u0928\u093f\u0902\u0917 \u0928\u094d\u092f\u0942\u091c \u092c\u094d\u0930\u0940\u092b",
        "\u092d\u093e\u0938\u094d\u0915\u0930 \u0905\u092a\u0921\u0947\u091f\u094d\u0938",
    )

    if any(marker in title_text for marker in digest_markers):
        return None

    keyword_dictionaries = get_all_disaster_keywords()

    # A specific disaster phrase in the headline is strong evidence.
    for keyword_dictionary in keyword_dictionaries:
        for category, keywords in keyword_dictionary.items():
            for keyword in keywords:
                if _contains_category_keyword(title_text, category, keyword):
                    return category

    # Targeted Hindi coal-mine headline vocabulary.
    hindi_mine_headline_phrases = (
        "\u0915\u094b\u092f\u0932\u093e \u0916\u0926\u093e\u0928",
        "\u0916\u0926\u093e\u0928 \u092e\u0947\u0902 \u092b\u0902\u0938\u0947 \u092e\u091c\u0926\u0942\u0930",
        "\u0916\u0926\u093e\u0928 \u092e\u0947\u0902 \u092b\u0902\u0938\u0947 \u0916\u0928\u093f\u0915",
        "\u0916\u0926\u093e\u0928 \u0939\u093e\u0926\u0938\u093e",
    )

    if any(
        contains_keyword(title_text, phrase)
        for phrase in hindi_mine_headline_phrases
    ):
        return "Industrial Accident"

    if not summary_text:
        return None

    # Summary-only evidence must be substantive.
    for keyword_dictionary in keyword_dictionaries:
        for category, keywords in keyword_dictionary.items():
            matched_keywords = [
                normalize_text(keyword)
                for keyword in keywords
                if _contains_category_keyword(summary_text, category, keyword)
            ]

            if not matched_keywords:
                continue

            distinct_matches = set(matched_keywords)

            occurrence_count = sum(
                summary_text.count(keyword)
                for keyword in distinct_matches
            )

            if len(distinct_matches) >= 2 or occurrence_count >= 2:
                return category

    return None


# =========================================================
# STRICT DISASTER RELEVANCE
# =========================================================

def is_disaster_related(
    title: str,
    summary: str = "",
) -> bool:
    """
    Accept articles containing a specific disaster or
    incident keyword.

    Generic disaster-management, rescue, relief and
    emergency-response terms are not sufficient.

    Industrial incidents are accepted only through their
    specific incident keywords.
    """

    return _find_disaster_category(
        title,
        summary,
    ) is not None


# =========================================================
# DISASTER CLASSIFICATION
# =========================================================

def classify_disaster(
    title: str,
    summary: str = "",
) -> str:
    """
    Return the disaster category.

    Returns 'Other' when no specific disaster keyword matches.
    """

    category = _find_disaster_category(
        title,
        summary,
    )

    return category if category else "Other"


# =========================================================
# LOCATION EXTRACTION
# =========================================================

def extract_location(
    title: str,
    summary: str = "",
) -> str | None:
    """
    Extract the first matching configured Indian
    state or union territory alias.
    """

    text = normalize_text(
        f"{title or ''} {summary or ''}"
    )

    if not text:
        return None

    for canonical_name, aliases in INDIAN_LOCATIONS.items():

        for alias in aliases:

            if contains_keyword(text, alias):
                return canonical_name

    return None
