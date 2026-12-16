# Field map

Only the official adoption training CSV is needed. Type 1 maps to dog and 2 to cat. Quantity must equal 1. AdoptionSpeed 4 is the long-wait label. Other valid labels 0–3 form the negative class. Keep valid age 0–360 in months. A missing, blank or conflicting PetID or RescuerID results in exclusion. Identical eight-field repeats collapse first. IDs sort records or define groups and never enter the prediction vector.

The 29 binary features are the cat indicator, male and female (Gender 1 and 2), small to extra large (MaturitySize 1 through 4), eight age intervals split at 1, 3, 6, 12, 24, 48 and 96 months, and cat interactions in age, size, sex order. Bins include their lower bound. Unknown sex and size use all-zero blocks. Those categories were absent in the eligible records. The oldest eligible listing was 255 months. Values up to 360 are accepted only for input consistency. Do not treat those estimates as well supported.

Coat color only prioritizes a match within the same species. Name, fees, views, rescue organization, donation amounts, description, adoption outcome and image count cannot be model inputs. No scores are interpreted as medical urgency or a pet’s value. The local adapter rejects malformed records and falls back to exposure when a model score is missing.
