from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
import re

TRAINING_DATA = [
    # ── Food & Dining ──────────────────────────────────────────────
    ("swiggy", "Food"), ("zomato", "Food"), ("dominos", "Food"), ("domino's", "Food"),
    ("mcdonalds", "Food"), ("mcdonald's", "Food"), ("kfc", "Food"), ("pizza hut", "Food"),
    ("subway", "Food"), ("burger king", "Food"), ("starbucks", "Food"),
    ("cafe coffee day", "Food"), ("ccd", "Food"), ("haldirams", "Food"),
    ("blinkit grocery", "Food"), ("bigbasket", "Food"), ("zepto", "Food"),
    ("dunzo grocery", "Food"), ("fresh vegetables", "Food"), ("milk", "Food"),
    ("restaurant", "Food"), ("cafe", "Food"), ("bakery", "Food"), ("dhaba", "Food"),
    ("lunch", "Food"), ("dinner", "Food"), ("breakfast", "Food"), ("snacks", "Food"),
    ("chai", "Food"), ("tea", "Food"), ("coffee", "Food"), ("juice", "Food"),
    ("groceries", "Food"), ("grocery", "Food"), ("vegetables", "Food"), ("fruits", "Food"),
    ("meat", "Food"), ("chicken", "Food"), ("fish", "Food"), ("eggs", "Food"),
    ("bread", "Food"), ("rice", "Food"), ("dal", "Food"), ("sabzi", "Food"),
    ("biryani", "Food"), ("pizza", "Food"), ("burger", "Food"), ("noodles", "Food"),
    ("food delivery", "Food"), ("meal", "Food"), ("tiffin", "Food"), ("canteen", "Food"),
    ("hotel food", "Food"), ("street food", "Food"), ("ice cream", "Food"),
    ("sweets", "Food"), ("mithai", "Food"), ("water bottle", "Food"),
    ("instamart", "Food"), ("jiomart", "Food"), ("nature's basket", "Food"),
    ("licious", "Food"), ("fresho", "Food"), ("milkbasket", "Food"),
    ("dunzo", "Food"), ("blinkit", "Food"), ("grofers", "Food"),

    # ── Transport ─────────────────────────────────────────────────
    ("uber", "Transport"), ("ola", "Transport"), ("rapido", "Transport"),
    ("metro", "Transport"), ("irctc", "Transport"), ("indigo", "Transport"),
    ("air india", "Transport"), ("spicejet", "Transport"), ("vistara", "Transport"),
    ("go first", "Transport"), ("akasa", "Transport"), ("air asia", "Transport"),
    ("petrol", "Transport"), ("fuel", "Transport"), ("parking", "Transport"),
    ("toll", "Transport"), ("bus ticket", "Transport"), ("train ticket", "Transport"),
    ("cab", "Transport"), ("auto rickshaw", "Transport"), ("auto", "Transport"),
    ("bike taxi", "Transport"), ("flight", "Transport"), ("travel", "Transport"),
    ("taxi", "Transport"), ("flight ticket", "Transport"), ("gas", "Transport"),
    ("diesel", "Transport"), ("cng", "Transport"), ("rickshaw", "Transport"),
    ("bus pass", "Transport"), ("monthly pass", "Transport"), ("metro card", "Transport"),
    ("fastag", "Transport"), ("highway toll", "Transport"), ("bridge toll", "Transport"),
    ("makemytrip", "Transport"), ("goibibo", "Transport"), ("cleartrip", "Transport"),
    ("ixigo", "Transport"), ("redbus", "Transport"), ("abhibus", "Transport"),
    ("yatra", "Transport"), ("ease my trip", "Transport"), ("easemytrip", "Transport"),
    ("car service", "Transport"), ("car repair", "Transport"), ("vehicle service", "Transport"),
    ("tyre", "Transport"), ("bike repair", "Transport"), ("servicing", "Transport"),

    # ── Shopping ──────────────────────────────────────────────────
    ("amazon", "Shopping"), ("flipkart", "Shopping"), ("myntra", "Shopping"),
    ("ajio", "Shopping"), ("nykaa", "Shopping"), ("meesho", "Shopping"),
    ("reliance digital", "Shopping"), ("croma", "Shopping"), ("ikea", "Shopping"),
    ("zara", "Shopping"), ("h&m", "Shopping"), ("lifestyle", "Shopping"),
    ("shoppers stop", "Shopping"), ("westside", "Shopping"), ("d-mart", "Shopping"),
    ("dmart", "Shopping"), ("big bazaar", "Shopping"), ("reliance trends", "Shopping"),
    ("pantaloons", "Shopping"), ("max fashion", "Shopping"), ("v-mart", "Shopping"),
    ("clothes", "Shopping"), ("clothing", "Shopping"), ("shirt", "Shopping"),
    ("shoes", "Shopping"), ("footwear", "Shopping"), ("sneakers", "Shopping"),
    ("kurta", "Shopping"), ("jeans", "Shopping"), ("dress", "Shopping"),
    ("saree", "Shopping"), ("accessories", "Shopping"), ("bag", "Shopping"),
    ("watch", "Shopping"), ("sunglasses", "Shopping"), ("electronics", "Shopping"),
    ("mobile", "Shopping"), ("laptop", "Shopping"), ("headphones", "Shopping"),
    ("earphones", "Shopping"), ("charger", "Shopping"), ("cable", "Shopping"),
    ("furniture", "Shopping"), ("home decor", "Shopping"), ("kitchen", "Shopping"),
    ("appliance", "Shopping"), ("gift", "Shopping"), ("toy", "Shopping"),
    ("stationery", "Shopping"), ("pen", "Shopping"), ("notebook", "Shopping"),
    ("tata cliq", "Shopping"), ("snapdeal", "Shopping"), ("lenskart", "Shopping"),
    ("pepperfry", "Shopping"), ("urban ladder", "Shopping"), ("firstcry", "Shopping"),

    # ── Entertainment ─────────────────────────────────────────────
    ("netflix", "Entertainment"), ("spotify", "Entertainment"), ("hotstar", "Entertainment"),
    ("disney hotstar", "Entertainment"), ("amazon prime", "Entertainment"),
    ("youtube premium", "Entertainment"), ("pvr", "Entertainment"), ("inox", "Entertainment"),
    ("bookmyshow", "Entertainment"), ("book my show", "Entertainment"),
    ("gaming", "Entertainment"), ("steam", "Entertainment"), ("playstation", "Entertainment"),
    ("xbox", "Entertainment"), ("nintendo", "Entertainment"), ("movies", "Entertainment"),
    ("concert", "Entertainment"), ("event", "Entertainment"), ("music", "Entertainment"),
    ("netflix subscription", "Entertainment"), ("spotify subscription", "Entertainment"),
    ("hotstar subscription", "Entertainment"), ("prime subscription", "Entertainment"),
    ("youtube subscription", "Entertainment"), ("district", "Entertainment"),
    ("arena", "Entertainment"), ("stadium", "Entertainment"), ("amphitheatre", "Entertainment"),
    ("theatre", "Entertainment"), ("cinema", "Entertainment"), ("multiplex", "Entertainment"),
    ("amusement park", "Entertainment"), ("water park", "Entertainment"),
    ("zoo", "Entertainment"), ("museum", "Entertainment"), ("arcade", "Entertainment"),
    ("jio cinema", "Entertainment"), ("zee5", "Entertainment"), ("sonyliv", "Entertainment"),
    ("mxplayer", "Entertainment"), ("alt balaji", "Entertainment"), ("voot", "Entertainment"),
    ("subscription", "Entertainment"), ("ott", "Entertainment"), ("streaming", "Entertainment"),
    ("ludo", "Entertainment"), ("chess", "Entertainment"), ("game", "Entertainment"),

    # ── Health ────────────────────────────────────────────────────
    ("pharmacy", "Health"), ("medical", "Health"), ("hospital", "Health"),
    ("apollo", "Health"), ("medplus", "Health"), ("1mg", "Health"),
    ("netmeds", "Health"), ("doctor", "Health"), ("clinic", "Health"),
    ("gym", "Health"), ("cult fit", "Health"), ("cultfit", "Health"),
    ("healthifyme", "Health"), ("fitness", "Health"), ("medicine", "Health"),
    ("vitamins", "Health"), ("supplements", "Health"), ("healthcare", "Health"),
    ("wellness", "Health"), ("personal care", "Health"), ("skincare", "Health"),
    ("haircare", "Health"), ("cosmetics", "Health"), ("salon", "Health"),
    ("spa", "Health"), ("massage", "Health"), ("yoga", "Health"),
    ("medication", "Health"), ("dental", "Health"), ("dentist", "Health"),
    ("eye care", "Health"), ("optician", "Health"), ("spectacles", "Health"),
    ("physiotherapy", "Health"), ("mental health", "Health"), ("therapy", "Health"),
    ("counseling", "Health"), ("meditation", "Health"), ("tablet", "Health"),
    ("syrup", "Health"), ("injection", "Health"), ("blood test", "Health"),
    ("lab test", "Health"), ("x-ray", "Health"), ("scan", "Health"),
    ("operation", "Health"), ("surgery", "Health"), ("nursing", "Health"),
    ("ambulance", "Health"), ("icu", "Health"), ("chemist", "Health"),
    ("pharmeasy", "Health"), ("tata 1mg", "Health"), ("practo", "Health"),
    ("lybrate", "Health"), ("mfine", "Health"), ("healthkart", "Health"),
    ("protein", "Health"), ("whey", "Health"), ("creatine", "Health"),
    ("ayurveda", "Health"), ("homeopathy", "Health"), ("patanjali", "Health"),

    # ── Utilities ─────────────────────────────────────────────────
    ("electricity", "Utilities"), ("electricity bill", "Utilities"),
    ("water bill", "Utilities"), ("water", "Utilities"),
    ("gas bill", "Utilities"), ("internet", "Utilities"), ("wifi", "Utilities"),
    ("airtel", "Utilities"), ("jio", "Utilities"), ("bsnl", "Utilities"),
    ("vi vodafone", "Utilities"), ("vodafone", "Utilities"), ("broadband", "Utilities"),
    ("recharge", "Utilities"), ("mobile recharge", "Utilities"), ("dth", "Utilities"),
    ("dth recharge", "Utilities"), ("cable", "Utilities"), ("cable bill", "Utilities"),
    ("utility", "Utilities"), ("utilities", "Utilities"), ("phone bill", "Utilities"),
    ("postpaid", "Utilities"), ("prepaid", "Utilities"), ("tata sky", "Utilities"),
    ("dish tv", "Utilities"), ("sun direct", "Utilities"), ("d2h", "Utilities"),
    ("bescom", "Utilities"), ("msedcl", "Utilities"), ("tata power", "Utilities"),
    ("adani electricity", "Utilities"), ("indane gas", "Utilities"),
    ("hp gas", "Utilities"), ("bharat gas", "Utilities"), ("lpg", "Utilities"),
    ("piped gas", "Utilities"), ("society maintenance", "Utilities"),
    ("maintenance charges", "Utilities"), ("municipal tax", "Utilities"),
    ("property tax", "Utilities"), ("sewage", "Utilities"),

    # ── Education ─────────────────────────────────────────────────
    ("udemy", "Education"), ("coursera", "Education"), ("byju", "Education"),
    ("byjus", "Education"), ("unacademy", "Education"), ("school fees", "Education"),
    ("college fees", "Education"), ("tuition", "Education"), ("books", "Education"),
    ("textbook", "Education"), ("coaching", "Education"), ("class", "Education"),
    ("course", "Education"), ("exam fees", "Education"), ("admission fees", "Education"),
    ("university fees", "Education"), ("hostel fees", "Education"),
    ("library", "Education"), ("skill course", "Education"), ("certificate", "Education"),
    ("workshop", "Education"), ("seminar", "Education"), ("training", "Education"),
    ("khan academy", "Education"), ("vedantu", "Education"), ("toppr", "Education"),
    ("white hat jr", "Education"), ("simplilearn", "Education"), ("upgrad", "Education"),
    ("great learning", "Education"), ("linkedin learning", "Education"),
    ("pluralsight", "Education"), ("edx", "Education"), ("skillshare", "Education"),
    ("pen drive course", "Education"), ("study material", "Education"),

    # ── Finance ───────────────────────────────────────────────────
    ("insurance", "Finance"), ("lic", "Finance"), ("mutual fund", "Finance"),
    ("sip", "Finance"), ("loan emi", "Finance"), ("emi", "Finance"),
    ("credit card", "Finance"), ("credit card bill", "Finance"),
    ("bank charges", "Finance"), ("fd", "Finance"), ("fixed deposit", "Finance"),
    ("investment", "Finance"), ("stocks", "Finance"), ("shares", "Finance"),
    ("trading", "Finance"), ("zerodha", "Finance"), ("groww", "Finance"),
    ("upstox", "Finance"), ("angel broking", "Finance"), ("hdfc securities", "Finance"),
    ("icici direct", "Finance"), ("paytm money", "Finance"), ("coin", "Finance"),
    ("ppf", "Finance"), ("nps", "Finance"), ("elss", "Finance"), ("ulip", "Finance"),
    ("term insurance", "Finance"), ("life insurance", "Finance"),
    ("health insurance", "Finance"), ("car insurance", "Finance"),
    ("bike insurance", "Finance"), ("home insurance", "Finance"),
    ("loan repayment", "Finance"), ("home loan", "Finance"), ("car loan", "Finance"),
    ("personal loan", "Finance"), ("education loan", "Finance"),
    ("interest", "Finance"), ("penalty", "Finance"), ("fine", "Finance"),
    ("tax", "Finance"), ("income tax", "Finance"), ("gst", "Finance"),
    ("tds", "Finance"), ("itr filing", "Finance"), ("ca fees", "Finance"),
    ("accountant", "Finance"), ("audit", "Finance"),

    # ── Rent ──────────────────────────────────────────────────────
    ("rent", "Rent"), ("house rent", "Rent"), ("pg rent", "Rent"),
    ("hostel rent", "Rent"), ("maintenance", "Rent"), ("flat rent", "Rent"),
    ("apartment rent", "Rent"), ("room rent", "Rent"), ("paying guest", "Rent"),
    ("pg", "Rent"), ("accommodation", "Rent"), ("lodge", "Rent"),
    ("tenant", "Rent"), ("landlord", "Rent"), ("deposit", "Rent"),
    ("advance rent", "Rent"), ("monthly rent", "Rent"),

    # ── Travel ────────────────────────────────────────────────────
    ("hotel", "Travel"), ("oyo", "Travel"), ("treebo", "Travel"),
    ("fabhotels", "Travel"), ("airbnb", "Travel"), ("zostel", "Travel"),
    ("resort", "Travel"), ("vacation", "Travel"), ("holiday", "Travel"),
    ("trip", "Travel"), ("tour", "Travel"), ("tourism", "Travel"),
    ("sightseeing", "Travel"), ("visa", "Travel"), ("passport", "Travel"),
    ("travel insurance", "Travel"), ("forex", "Travel"), ("currency exchange", "Travel"),
    ("international travel", "Travel"), ("domestic travel", "Travel"),
    ("honeymoon", "Travel"), ("backpacking", "Travel"), ("hostel stay", "Travel"),

    # ── Other ─────────────────────────────────────────────────────
    ("atm withdrawal", "Other"), ("cash withdrawal", "Other"), ("cash", "Other"),
    ("transfer", "Other"), ("upi transfer", "Other"), ("neft", "Other"),
    ("rtgs", "Other"), ("donation", "Other"), ("charity", "Other"),
    ("temple", "Other"), ("church", "Other"), ("mosque", "Other"),
    ("festival", "Other"), ("pooja", "Other"), ("puja", "Other"),
    ("marriage", "Other"), ("wedding", "Other"), ("birthday", "Other"),
    ("party", "Other"), ("celebration", "Other"), ("gift card", "Other"),
    ("miscellaneous", "Other"), ("misc", "Other"), ("other", "Other"),
    ("unknown", "Other"), ("general", "Other"), ("personal", "Other"),
]

class ExpenseCategoriser:
    def __init__(self):
        texts = [item[0] for item in TRAINING_DATA]
        labels = [item[1] for item in TRAINING_DATA]

        self.pipeline = Pipeline([
            ('tfidf', TfidfVectorizer(analyzer='char_wb', ngram_range=(2, 4), lowercase=True)),
            ('clf', MultinomialNB(alpha=0.1))
        ])
        self.pipeline.fit(texts, labels)

    def categorise(self, text: str) -> str:
        if not text:
            return "Other"
        cleaned = re.sub(r'[^a-zA-Z0-9\s]', ' ', text.lower()).strip()
        if not cleaned:
            return "Other"
        try:
            return self.pipeline.predict([cleaned])[0]
        except:
            return "Other"

# Singleton instance
categoriser = ExpenseCategoriser()