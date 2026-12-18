import re
from collections.abc import Iterator

from .classifier import (
    INDIAN_LOCATIONS,
    normalize_text,
)
from .location_data import (
    AMBIGUOUS_DISTRICT_ALIASES,
    DISTRICT_ALIAS_INDEX,
)


_DISTRICT_CONTEXT_PATTERN = re.compile(
    r"\b(?:district|dist\.?)\b",
    re.IGNORECASE,
)

_AMBIGUOUS_ALIASES = frozenset(
    AMBIGUOUS_DISTRICT_ALIASES
)


def _find_spans(
    text: str,
    phrase: str,
) -> Iterator[tuple[int, int]]:
    """
    Yield Unicode-aware whole-word/phrase match positions.
    Both inputs must already be normalized.
    """

    if not text or not phrase:
        return

    pattern = re.compile(
        r"(?<!\w)" + re.escape(phrase) + r"(?!\w)"
    )

    for match in pattern.finditer(text):
        yield match.span()


def _matched_states(text: str) -> set[str]:
    """
    Return canonical states/UTs explicitly mentioned in the text.
    """

    matched = set()

    for canonical_state, aliases in INDIAN_LOCATIONS.items():
        for alias in aliases:
            normalized_alias = normalize_text(alias)

            if any(_find_spans(text, normalized_alias)):
                matched.add(canonical_state)
                break

    return matched


def _has_district_context(
    text: str,
    start: int,
    end: int,
    window: int = 45,
) -> bool:
    """
    Check for nearby English district wording.
    """

    left = max(0, start - window)
    right = min(len(text), end + window)

    return _DISTRICT_CONTEXT_PATTERN.search(
        text[left:right]
    ) is not None


def _has_delhi_direction_context(
    text: str,
    alias: str,
) -> bool:
    """
    East and West are accepted only when explicitly associated
    with Delhi, not when used as ordinary directional words.
    """

    pattern = re.compile(
        r"(?<!\w)"
        + re.escape(alias)
        + r"(?!\w)"
        + r".{0,35}"
        + r"(?<!\w)delhi(?!\w)"
        r"|"
        r"(?<!\w)delhi(?!\w)"
        r".{0,35}"
        + r"(?<!\w)"
        + re.escape(alias)
        + r"(?!\w)"
    )

    return pattern.search(text) is not None


def _candidate_is_valid(
    text: str,
    alias: str,
    district: str,
    state: str,
    requires_context: bool,
    start: int,
    end: int,
    matched_states: set[str],
) -> bool:
    """
    Apply conservative context rules before accepting a district.
    """

    # Explicitly mentioned states must not contradict the candidate.
    if matched_states and state not in matched_states:
        return False

    # These aliases are ordinary directional words.
    if alias in {"east", "west"}:
        return (
            state == "Delhi"
            and _has_delhi_direction_context(text, alias)
        )

    # NTR is an abbreviation and requires explicit district wording.
    if alias == "ntr":
        return _has_district_context(text, start, end)

    # Ambiguous district names always require explicit state context.
    if alias in _AMBIGUOUS_ALIASES:
        return state in matched_states

    # Short aliases require district wording or explicit state context.
    if requires_context:
        return (
            _has_district_context(text, start, end)
            or state in matched_states
        )

    return True


def _matched_state_spans(
    text: str,
    matched_states: set[str],
) -> list[tuple[int, int]]:
    """
    Find the strongest explicit state/UT name occurrences.

    When a full state name is present, shorter aliases belonging
    to that same state are not treated as separate state spans.
    """

    spans = []

    for state in matched_states:
        matches = []

        for alias in INDIAN_LOCATIONS[state]:
            normalized_alias = normalize_text(alias)
            alias_spans = list(_find_spans(text, normalized_alias))

            if alias_spans:
                matches.append((len(normalized_alias), alias_spans))

        if not matches:
            continue

        longest_length = max(length for length, _ in matches)

        for length, alias_spans in matches:
            if length == longest_length:
                spans.extend(alias_spans)

    return list(set(spans))


def extract_district_location(
    title: str,
    summary: str = "",
) -> str | None:
    """
    Extract a confidently identified district and its state.

    Returns:
        "District, State" when exactly one district/state pair
        can be resolved.

        None when evidence is missing, contradictory, or ambiguous.

    Overlapping shorter aliases inside longer district names or
    explicit full state names are suppressed.
    """

    text = normalize_text(f"{title} {summary}")

    if not text:
        return None

    matched_states = _matched_states(text)
    state_spans = _matched_state_spans(text, matched_states)

    candidate_matches = []

    for alias, entries in DISTRICT_ALIAS_INDEX.items():
        normalized_alias = normalize_text(alias)

        if not normalized_alias:
            continue

        spans = list(_find_spans(text, normalized_alias))

        if not spans:
            continue

        for start, end in spans:

            # A district alias occurring only inside an explicit
            # state/UT name is not an independent district mention.
            inside_state_name = any(
                start >= state_start and end <= state_end
                for state_start, state_end in state_spans
            )

            for (
                district,
                state,
                alias_type,
                requires_context,
            ) in entries:

                # Preserve the first occurrence when the district
                # and state/UT have identical names.
                same_named_district_state = (
                    normalize_text(district) == normalize_text(state)
                    and len(spans) >= 2
                    and start < max(
                        span_start for span_start, _ in spans
                    )
                )

                if inside_state_name and not same_named_district_state:
                    continue

                if not _candidate_is_valid(
                    text=text,
                    alias=normalized_alias,
                    district=district,
                    state=state,
                    requires_context=requires_context,
                    start=start,
                    end=end,
                    matched_states=matched_states,
                ):
                    continue

                candidate_matches.append(
                    (district, state, start, end)
                )

    # Prefer a longer district-name match when a shorter alias
    # is completely contained within that same text span.
    filtered_matches = []

    for candidate in candidate_matches:
        district, state, start, end = candidate

        contained_by_longer_match = any(
            other_start <= start
            and other_end >= end
            and (
                other_start < start
                or other_end > end
            )
            for other_district, other_state, other_start, other_end
            in candidate_matches
        )

        if not contained_by_longer_match:
            filtered_matches.append(candidate)

    candidates = {
        (district, state)
        for district, state, start, end in filtered_matches
    }

    # Never choose arbitrarily when multiple districts are present.
    if len(candidates) != 1:
        return None

    district, state = next(iter(candidates))

    # Preserve the official uppercase presentation of this abbreviation.
    if district.casefold() == "ntr":
        district = "NTR"

    return f"{district}, {state}"
