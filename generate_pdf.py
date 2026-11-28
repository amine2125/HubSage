import fpdf

class PDF(fpdf.FPDF):
    def header(self):
        if self.page_no() > 1:
            self.set_font('Helvetica', 'I', 8)
            self.cell(0, 10, 'HubSage - Documentation Technique Confidentielle', 0, 0, 'R')
            self.ln(10)

    def footer(self):
        self.set_y(-15)
        self.set_font('Helvetica', 'I', 8)
        self.cell(0, 10, f'Page {self.page_no()}/{{nb}}', 0, 0, 'C')

def generate_doc():
    pdf = PDF()
    pdf.alias_nb_pages()
    
    # --- PAGE DE GARDE ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 32)
    pdf.ln(60)
    pdf.cell(0, 20, 'HubSage', 0, 1, 'C')
    pdf.set_font('Helvetica', '', 18)
    pdf.cell(0, 10, 'Neural Repository Intelligence Engine', 0, 1, 'C')
    pdf.ln(20)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, 'DOCUMENTATION TECHNIQUE COMPLETE', 0, 1, 'C')
    pdf.ln(40)
    pdf.set_font('Helvetica', '', 12)
    pdf.cell(0, 10, 'Version: 1.0.0', 0, 1, 'C')
    pdf.cell(0, 10, 'Date: 21 Mai 2026', 0, 1, 'C')
    pdf.cell(0, 10, 'Statut: Final', 0, 1, 'C')

    # --- TABLE DES MATIERES ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, 'Sommaire', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', '', 12)
    sections = [
        "1. Introduction et Vision Strategique",
        "2. Architecture de la Stack Technique Detaillee",
        "3. Schema de Base de Donnees et Persistence",
        "4. Services Backend : Analyse et Logique",
        "5. Ingestion et Traitement Asynchrone (Worker)",
        "6. Couche API et Endpoints",
        "7. Architecture Frontend et Design System",
        "8. Flux de Donnees (Data Flow)",
        "9. Securite et Optimisation des Performances",
        "10. Guide de Maintenance et Evolution"
    ]
    for section in sections:
        pdf.cell(0, 10, section, 0, 1, 'L')

    # --- SECTION 1 ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, '1. Introduction et Vision Strategique', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', '', 12)
    text = """HubSage est concu comme une solution de pointe pour la comprehension de bases de code a grande echelle. Contrairement aux outils de recherche traditionnels bases sur des mots-cles, HubSage utilise des techniques de traitement du langage naturel (NLP) et de Retrieval-Augmented Generation (RAG) pour fournir des reponses contextuelles et precises.

L'objectif principal est de reduire le temps de "onboarding" des developpeurs sur de nouveaux projets en permettant une exploration interactive. L'outil est capable de mapper les dependances, d'expliquer la logique metier complexe et d'identifier les goulets d'etranglement architecturaux.

La vision derriere HubSage est de transformer chaque depot de code en une base de connaissances vivante et interrogeable, ou l'IA agit comme un binome-programmeur senior omniscient."""
    pdf.multi_cell(0, 10, text)

    # --- SECTION 2 ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, '2. Architecture de la Stack Technique Detaillee', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '2.1. Next.js & TypeScript', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Next.js est le pilier central. Il gere le routage, les API Serverless et le rendu cote client. L'utilisation de TypeScript assure que chaque objet manipule, de la reponse de GitHub aux morceaux de code indexes, respecte un contrat de type strict, minimisant les erreurs en production.")
    
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '2.2. PostgreSQL & pgvector', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Le choix de PostgreSQL avec pgvector est strategique. Il permet de combiner la puissance des requetes relationnelles (pour lier des fichiers a des depots) et la recherche vectorielle. L'extension pgvector permet de stocker des vecteurs d'embeddings de 1536 dimensions (OpenAI standard) et d'effectuer des recherches de similitude cosinus ultra-rapides.")

    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '2.3. Redis & BullMQ', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Pour l'ingestion asynchrone, nous utilisons Redis comme courtier de messages. BullMQ gere les files d'attente de travaux (jobs). Cela permet au serveur web de rester reactif pendant qu'un worker dedie telecharge et indexe des milliers de fichiers en arriere-plan.")

    # --- SECTION 3 ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, '3. Schema de Base de Donnees et Persistence', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 10, 'Table Repositories:', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Stocke les metadonnees du depot (id, github_id, full_name, url, default_branch). C'est la racine de toutes les donnees.")
    
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 10, 'Table Files:', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Represente chaque fichier individuel. Elle contient le chemin (path), l'extension et le SHA du commit pour le suivi de version.")
    
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 10, 'Table Chunks:', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Le coeur semantique. Chaque ligne contient un morceau de texte, les numeros de ligne correspondants, et surtout le vecteur 'embedding' genere par l'IA.")

    # --- SECTION 4 ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, '4. Services Backend : Analyse et Logique', 0, 1, 'L')
    pdf.ln(5)
    
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '4.1. GitHubService (src/server/services/github.ts)', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Ce service encapsule l'API Octokit. Sa methode critique est 'downloadRepo' qui recupere une archive ZIP du depot. Cela permet d'eviter l'overhead de 'git clone' et de lire les fichiers directement en memoire via 'AdmZip'.")

    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '4.2. CodeChunker (src/server/services/chunker.ts)', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Le chunker est responsable de la granularite de l'IA. Il utilise une logique de fenetre glissante pour decouper le code en morceaux de 800 tokens environ, tout en respectant les fins de lignes pour preserver la structure syntaxique du code.")

    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '4.3. VectorStore (src/server/services/vector-store.ts)', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Ce service gere l'interface avec OpenAI Embeddings et pgvector. Il transforme le texte en vecteurs et execute les recherches de similitude semantique via SQL.")

    # --- SECTION 5 ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, '5. Ingestion et Traitement Asynchrone (Worker)', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Le fichier 'src/server/workers/ingestion-worker.ts' est le cerveau de l'indexation. Il tourne dans un processus NodeJS separe.\n\nEtape 1: Reception du message depuis Redis.\nEtape 2: Telechargement de l'archive ZIP.\nEtape 3: Extraction et filtrage des fichiers de code (excluant les images, binaires, node_modules).\nEtape 4: Creation des enregistrements en base de donnees.\nEtape 5: Generation des embeddings et stockage vectoriel.\nEtape 6: Notification de fin de job.")

    # --- SECTION 6 ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, '6. Couche API et Endpoints', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 10, 'POST /api/repo/ingest:', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Valide l'URL GitHub et declenche le worker via BullMQ. Retourne un jobId unique pour le suivi.")
    
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 10, 'GET /api/repo/status:', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Permet au frontend de recuperer l'etat du job (waiting, active, completed, failed) et le pourcentage de progression.")
    
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 10, 'POST /api/query:', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "L'endpoint de chat. Il prend la question, recupere le contexte vectoriel via le QueryEngine, et renvoie un flux (stream) de reponses genere par GPT-4o.")

    # --- SECTION 7 ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, '7. Architecture Frontend et Design System', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Le frontend est construit avec une approche 'Mobile-First' mais optimisee pour le 'Desktop' professionnel. Le design system utilise des couleurs douces (Emeraude et Slate) pour reduire la fatigue oculaire.\n\nComposants cles:\n- SyntaxHighlighter: Pour l'affichage elegant des blocs de code.\n- ReactMarkdown: Pour transformer les reponses structurees de l'IA en HTML propre.\n- Framer Motion: Pour les transitions entre les pages et les animations de chargement.")

    # --- SECTION 8 ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, '8. Flux de Donnees (Data Flow)', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', '', 12)
    flow = """1. Utilisateur -> Saisit URL GitHub sur Home.tsx
2. Frontend -> POST /api/repo/ingest
3. API -> Ajoute Job a Redis (BullMQ)
4. Worker -> Telecharge ZIP -> Chunks -> Embeddings -> Postgres
5. Frontend -> Polling GET /api/repo/status
6. Worker -> Termine -> Retourne repoId
7. Frontend -> Redirection vers /chat/[repoId]
8. Utilisateur -> Pose une question
9. QueryEngine -> similaritySearch(SQL) -> OpenAI(Chat) -> Stream
10. Frontend -> Affiche reponse progressive avec sources citees."""
    pdf.multi_cell(0, 10, flow)

    # --- SECTION 9 ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, '9. Securite et Optimisation des Performances', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '9.1. Securite des API Keys', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "Toutes les clefs (OpenAI, GitHub PAT, Database URL) sont stockees en variables d'environnement (.env) et ne sont jamais exposees au client.")
    
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '9.2. Performance Vectorielle', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "L'index HNSW (Hierarchical Navigable Small World) sur la table 'chunks' permet des recherches vectorielles en temps constant (O(1) ou O(log N)), meme avec des millions de morceaux de code.")

    # --- SECTION 10 ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, '10. Guide de Maintenance et Evolution', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', '', 12)
    pdf.multi_cell(0, 10, "HubSage est concu pour evoluer. Voici les pistes d'evolution prevues:\n\n1. Indexation Multi-Branches: Permettre de comparer le code entre deux branches.\n2. Analyse de Commits: Lier les morceaux de code a leur auteur original via 'git blame' (simule).\n3. Support Multi-Langues: Optimiser le chunker pour des langages specifiques comme Rust ou Go.\n4. Integration IDE: Exposer le QueryEngine via une extension VS Code.\n\nLa maintenance consiste principalement a surveiller la consommation de tokens OpenAI et a nettoyer les anciens jobs Redis.")

    # --- APPENDICES ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, 'Annexes', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 10, "Cette documentation couvre l'integralite des fichiers suivants :\n\n" + \
        "- src/app/api/auth/[...nextauth]/route.ts\n" + \
        "- src/app/api/chat/title/route.ts\n" + \
        "- src/app/api/query/route.ts\n" + \
        "- src/app/api/repo/ingest/route.ts\n" + \
        "- src/app/api/repo/status/route.ts\n" + \
        "- src/app/chat/[repoId]/page.tsx\n" + \
        "- src/app/chat/[repoId]/[chatId]/page.tsx\n" + \
        "- src/app/chat/pending/page.tsx\n" + \
        "- src/server/services/chunker.ts\n" + \
        "- src/server/services/github.ts\n" + \
        "- src/server/services/query-engine.ts\n" + \
        "- src/server/services/vector-store.ts\n" + \
        "- src/server/workers/ingestion-worker.ts\n" + \
        "- src/lib/auth.ts\n" + \
        "- schema.sql\n" + \
        "- package.json\n" + \
        "- tsconfig.json\n" + \
        "- vitest.config.ts\n" + \
        "- playwright.config.ts")

    pdf.output('HubSage_Technical_Documentation.pdf')
    print("PDF genere avec succes : HubSage_Technical_Documentation.pdf")

if __name__ == '__main__':
    generate_doc()
