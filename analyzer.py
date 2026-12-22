
import re
import math
import io
from collections import Counter
from zipfile import ZipFile

import pymupdf
from docx import Document


MAX_FILE_SIZE = 5 * 1024 * 1024
MAX_TEXT_LENGTH = 60000
MAX_PDF_PAGES = 25

SKILLS = {
    "Python": ["python"],
    "Java": ["java"],
    "JavaScript": ["javascript", "js"],
    "TypeScript": ["typescript"],
    "C++": ["c++", "cpp"],
    "C#": ["c#"],
    "SQL": ["sql"],
    "HTML": ["html", "html5"],
    "CSS": ["css", "css3"],
    "React": ["react", "react.js", "reactjs"],
    "Angular": ["angular"],
    "Node.js": ["node.js", "nodejs"],
    "Flask": ["flask"],
    "Django": ["django"],
    "FastAPI": ["fastapi"],
    "REST API": ["rest api", "restful api"],
    "MongoDB": ["mongodb"],
    "MySQL": ["mysql"],
    "PostgreSQL": ["postgresql", "postgres"],
    "SQLite": ["sqlite"],
    "Machine Learning": ["machine learning"],
    "Deep Learning": ["deep learning"],
    "Artificial Intelligence": ["artificial intelligence", "ai"],
    "Generative AI": ["generative ai", "genai"],
    "NLP": ["nlp", "natural language processing"],
    "Computer Vision": ["computer vision"],
    "TensorFlow": ["tensorflow"],
    "PyTorch": ["pytorch"],
    "Scikit-learn": ["scikit-learn", "sklearn"],
    "Pandas": ["pandas"],
    "NumPy": ["numpy"],
    "Matplotlib": ["matplotlib"],
    "Seaborn": ["seaborn"],
    "Plotly": ["plotly"],
    "Power BI": ["power bi", "powerbi"],
    "Tableau": ["tableau"],
    "Excel": ["excel", "ms excel"],
    "Data Analysis": ["data analysis", "data analytics"],
    "Data Visualization": ["data visualization"],
    "Statistics": ["statistics", "statistical analysis"],
    "LangChain": ["langchain"],
    "LangGraph": ["langgraph"],
    "RAG": ["rag", "retrieval augmented generation"],
    "LLM": ["llm", "large language model"],
    "Prompt Engineering": ["prompt engineering"],
    "FAISS": ["faiss"],
    "AWS": ["aws", "amazon web services"],
    "Azure": ["azure"],
    "Google Cloud": ["google cloud", "gcp"],
    "Docker": ["docker"],
    "Kubernetes": ["kubernetes"],
    "DevOps": ["devops"],
    "CI/CD": ["ci/cd", "cicd"],
    "Git": ["git"],
    "GitHub": ["github"],
    "Linux": ["linux"],
    "Selenium": ["selenium"],
    "Software Testing": ["software testing"],
    "Automation": ["automation"],
    "Agile": ["agile"],
    "Scrum": ["scrum"],
    "Data Structures": ["data structures", "dsa"],
    "OOP": ["object oriented programming", "oops", "oop"],
    "Communication": ["communication skills", "communication"],
    "Leadership": ["leadership"],
    "Problem Solving": ["problem solving", "problem-solving"],
    "Teamwork": ["teamwork", "team collaboration"]
}


STOPWORDS = set("""
a an the and or of in on for with to from by at as is are
was were be been being that this these those it its you
your we our they their have has had will can should would
could must about into using use used work working job role
candidate company position required requirements experience
responsibilities skills ability strong good excellent
knowledge looking seeking preferred minimum years year
including relevant apply
""".split())


SECTION_PATTERNS = {
    "Summary": r"\b(summary|profile|objective|about me)\b",
    "Education": r"\b(education|academic qualifications)\b",
    "Skills": r"\b(technical skills|skills|competencies)\b",
    "Projects": r"\b(projects|academic projects|personal projects)\b",
    "Experience": r"\b(experience|employment|internship|internships)\b",
    "Certifications": r"\b(certifications|certificates)\b",
    "Achievements": r"\b(achievements|awards|accomplishments)\b"
}


def extract_resume(filename, data):

    if not data:
        raise ValueError("The uploaded file is empty.")

    if len(data) > MAX_FILE_SIZE:
        raise ValueError("Resume file must be below 5 MB.")

    filename = filename.lower()

    if filename.endswith(".pdf"):

        if b"%PDF-" not in data[:1024]:
            raise ValueError("Invalid PDF file.")

        with pymupdf.open(
            stream=data,
            filetype="pdf"
        ) as document:

            if document.is_encrypted:
                raise ValueError(
                    "Please upload an unlocked PDF."
                )

            if len(document) > MAX_PDF_PAGES:
                raise ValueError(
                    "Resume cannot exceed 25 pages."
                )

            text = "\n".join(
                page.get_text("text", sort=True)
                for page in document
            )

    elif filename.endswith(".docx"):

        stream = io.BytesIO(data)

        with ZipFile(stream) as archive:
            total_size = sum(
                item.file_size
                for item in archive.infolist()
            )

            if total_size > 25 * 1024 * 1024:
                raise ValueError(
                    "DOCX file is too large to process."
                )

        stream.seek(0)

        document = Document(stream)

        parts = [
            paragraph.text
            for paragraph in document.paragraphs
        ]

        for table in document.tables:
            for row in table.rows:
                for cell in row.cells:
                    parts.append(cell.text)

        text = "\n".join(parts)

    else:
        raise ValueError(
            "Only PDF and DOCX files are supported."
        )

    text = text.strip()

    if len(text) < 30:
        raise ValueError(
            "No readable resume text found. "
            "Scanned PDFs require OCR."
        )

    if len(text) > MAX_TEXT_LENGTH:
        raise ValueError("Resume contains too much text.")

    return text


def extract_skills(text):

    text = text.lower()
    found = []

    for skill, aliases in SKILLS.items():

        for alias in aliases:

            pattern = (
                r"(?<!\w)"
                + re.escape(alias)
                + r"(?!\w)"
            )

            if re.search(pattern, text):
                found.append(skill)
                break

    return sorted(found)


def tokenize(text):

    words = re.findall(
        r"[a-z][a-z0-9+#.-]*",
        text.lower()
    )

    return [
        word.strip(".-")
        for word in words
        if len(word.strip(".-")) >= 2
        and word.strip(".-") not in STOPWORDS
    ]


def extract_keywords(text, limit=30):

    words = tokenize(text)
    counts = Counter(words)

    return [
        word
        for word, count in counts.most_common(limit)
    ]


def calculate_similarity(resume_text, job_description):

    documents = [
        Counter(tokenize(resume_text)),
        Counter(tokenize(job_description))
    ]

    vocabulary = set(documents[0]) | set(documents[1])

    vectors = []

    for document in documents:

        vector = {}

        for word in vocabulary:

            frequency = document.get(word, 0)

            document_frequency = sum(
                word in item
                for item in documents
            )

            idf = math.log(
                3 / (1 + document_frequency)
            ) + 1

            if frequency:
                vector[word] = (
                    1 + math.log(frequency)
                ) * idf

        vectors.append(vector)

    vector_a, vector_b = vectors

    dot_product = sum(
        vector_a.get(word, 0)
        * vector_b.get(word, 0)
        for word in vocabulary
    )

    norm_a = math.sqrt(
        sum(value * value for value in vector_a.values())
    )

    norm_b = math.sqrt(
        sum(value * value for value in vector_b.values())
    )

    if not norm_a or not norm_b:
        return 0

    similarity = dot_product / (norm_a * norm_b)

    return round(
        min(1, max(0, similarity)) * 100,
        1
    )


def check_sections(resume_text):

    return {
        section: bool(
            re.search(
                pattern,
                resume_text,
                re.IGNORECASE
            )
        )
        for section, pattern in SECTION_PATTERNS.items()
    }


def analyze_resume(resume_text, job_description):

    if len(job_description.strip()) < 30:
        raise ValueError(
            "Please enter a detailed job description."
        )

    if len(job_description) > 30000:
        raise ValueError(
            "Job description is too long."
        )

    resume_skills = set(
        extract_skills(resume_text)
    )

    required_skills = set(
        extract_skills(job_description)
    )

    matched_skills = sorted(
        resume_skills & required_skills
    )

    missing_skills = sorted(
        required_skills - resume_skills
    )

    if required_skills:

        skill_score = round(
            len(matched_skills)
            / len(required_skills) * 100,
            1
        )

    else:
        skill_score = None

    job_keywords = set(
        extract_keywords(job_description)
    )

    resume_words = set(
        tokenize(resume_text)
    )

    matched_keywords = sorted(
        job_keywords & resume_words
    )

    missing_keywords = sorted(
        job_keywords - resume_words
    )

    keyword_score = round(
        len(matched_keywords)
        / max(len(job_keywords), 1) * 100,
        1
    )

    similarity_score = calculate_similarity(
        resume_text,
        job_description
    )

    if skill_score is not None:

        match_score = round(
            skill_score * 0.60
            + keyword_score * 0.25
            + similarity_score * 0.15,
            1
        )

    else:

        match_score = round(
            keyword_score * 0.65
            + similarity_score * 0.35,
            1
        )

    sections = check_sections(resume_text)

    recommendations = []

    if missing_skills:

        recommendations.append(
            "Review these job-related skills: "
            + ", ".join(missing_skills[:8])
            + ". Add them only if you possess them."
        )

    if not sections["Summary"]:

        recommendations.append(
            "Consider adding a professional summary "
            "tailored to the target role."
        )

    if not sections["Projects"]:

        recommendations.append(
            "Consider including relevant projects "
            "with measurable outcomes."
        )

    if keyword_score < 60:

        recommendations.append(
            "Improve relevant keyword coverage "
            "without unnecessary keyword stuffing."
        )

    if not recommendations:

        recommendations.append(
            "Your resume contains strong relevant "
            "information. Focus on measurable achievements."
        )

    if match_score >= 80:
        match_level = "Strong Match"

    elif match_score >= 60:
        match_level = "Good Match"

    elif match_score >= 40:
        match_level = "Moderate Match"

    else:
        match_level = "Needs Improvement"

    return {
        "match_score": match_score,
        "match_level": match_level,
        "skill_score": skill_score,
        "keyword_score": keyword_score,
        "similarity_score": similarity_score,
        "resume_skills": sorted(resume_skills),
        "required_skills": sorted(required_skills),
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "matched_keywords": matched_keywords,
        "missing_keywords": missing_keywords,
        "sections": sections,
        "word_count": len(resume_text.split()),
        "recommendations": recommendations
    }
