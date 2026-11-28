import fpdf

class PDF(fpdf.FPDF):
    def header(self):
        if self.page_no() > 1:
            self.set_font('Helvetica', 'I', 8)
            self.cell(0, 10, 'HubSage - Deep Technical Audit & File-by-File Analysis', 0, 0, 'R')
            self.ln(10)

    def footer(self):
        self.set_y(-15)
        self.set_font('Helvetica', 'I', 8)
        self.cell(0, 10, f'Page {self.page_no()}/{{nb}}', 0, 0, 'C')

def generate_deep_doc():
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
    pdf.cell(0, 10, 'DEEP TECHNICAL AUDIT: FILE-BY-FILE ANALYSIS', 0, 1, 'C')
    pdf.ln(40)
    pdf.set_font('Helvetica', '', 12)
    pdf.cell(0, 10, 'Version: 1.1.0', 0, 1, 'C')
    pdf.cell(0, 10, 'Date: 21 Mai 2026', 0, 1, 'C')
    pdf.cell(0, 10, 'Scope: Comprehensive Source Code Audit', 0, 1, 'C')

    # --- INTRODUCTION ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 20)
    pdf.cell(0, 15, '1. Introduction au Deep Audit', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 11)
    pdf.multi_cell(0, 8, "Ce document depasse la simple presentation de la stack pour entrer dans le coeur algorithmique de chaque fichier composant HubSage. Nous analysons ici les structures de donnees, les flux de controle asynchrones, la gestion des erreurs et les dependances inter-modules. L'objectif est de fournir une base de connaissances exhaustive pour la maintenance corrective et l'evolution architecturale du projet.")

    # --- SERVICES ANALYSIS ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 18)
    pdf.cell(0, 15, '2. Analyse des Services (src/server/services)', 0, 1, 'L')

    # GitHubService
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '2.1. github.ts : L\'interface avec l\'ecosysteme GitHub', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """Ce fichier definit la classe GitHubService, qui utilise la bibliotheque 'octokit' pour interagir avec l'API REST de GitHub.
    
- Interface RepoMetadata : Definit la structure stricte des donnees d'un depot (id, nom, branche par defaut, etc.). Cela evite les 'any' et garantit la securite du typage lors de l'insertion en base de donnees.
- getRepoMetadata(owner, repo) : Effectue un appel REST a '/repos/{owner}/{repo}'. C'est la premiere etape de toute ingestion pour valider l'existence du depot.
- downloadRepo(owner, repo, ref) : Utilise l'endpoint 'downloadZipballArchive'. Contrairement a un 'git clone', cet appel retourne un Buffer binaire (ZIP). C'est un choix de design critique pour la performance car il evite la creation de milliers de petits fichiers sur le disque du serveur.
- isCodeFile(path) : Une fonction utilitaire utilisant une liste blanche d'extensions (.ts, .py, .go, etc.). Elle agit comme un filtre de premier niveau pour ignorer les assets non textuels (images, videos) et les binaires, optimisant ainsi les couts de tokens IA.""")
    pdf.ln(5)

    # CodeChunker
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '2.2. chunker.ts : La segmentation sémantique', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """Le CodeChunker est responsable de la transformation du texte brut en unites logiques traitables par un LLM.
    
- Strategie de Chunking : Utilise une approche par fenetre avec chevauchement (overlap). 
- maxChunkSize (800 tokens) : Equilibre entre le contexte fourni a l'IA et les limites de fenetre de contexte du modele.
- overlap (100 tokens) : Garantit que les concepts a cheval sur deux morceaux ne sont pas perdus, permettant au moteur de recherche de trouver des correspondances meme si la coupure est mal placee.
- estimateTokenCount : Utilise une heuristique simple (1 token = 4 caracteres). C'est une approximation rapide qui evite d'importer une lourde bibliotheque de tokenisation (comme tiktoken) dans le processus de build, gagnant en vitesse d'execution.""")
    pdf.ln(5)

    # VectorStore
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '2.3. vector-store.ts : L\'intelligence vectorielle', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """Ce service fait le lien entre l'API OpenAI Embeddings et la base PostgreSQL.
    
- embedAndStore(chunks) : 
    1. Envoie une requete batch a OpenAI (modèle text-embedding-3-small) pour obtenir les vecteurs de tous les morceaux d'un fichier en une seule fois.
    2. Utilise la bibliotheque 'postgres' pour effectuer une insertion massive (INSERT INTO chunks ...). L'embedding est converti en chaine JSON avant d'etre caste en type 'vector' par la base de donnees.
- similaritySearch(query, repoId) : 
    1. Vectorise la question de l'utilisateur.
    2. Execute une requete SQL utilisant l'operateur de distance cosinus ( <=> ). 
    3. La jointure (JOIN) avec la table 'files' et 'repositories' permet de filtrer les resultats par projet, garantissant qu'une question sur le Projet A ne recoit pas de reponses du Projet B.""")

    # QueryEngine
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '2.4. query-engine.ts : L\'orchestrateur de la réponse', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """Le QueryEngine transforme une recherche vectorielle brute en une reponse humaine et structuree.
    
- Logique de Contextualisation : Il construit un prompt complexe qui inclut non seulement la question, mais aussi les 'Top 10' morceaux de code les plus pertinents recuperes du VectorStore.
- System Prompt : Contient des instructions de 'Persona' (HubSage) et des regles de formatage strictes (Citations numériques [1], sections Sources). Cela garantit la fiabilite de l'assistant.
- Streaming : Retourne une promesse de completion OpenAI avec 'stream: true'. Cela permet a l'utilisateur de voir la reponse s'afficher mot par mot, reduisant la perception de latence.""")

    # --- WORKER ANALYSIS ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 18)
    pdf.cell(0, 15, '3. Analyse du Worker (src/server/workers)', 0, 1, 'L')
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '3.1. ingestion-worker.ts : Le moteur de traitement de masse', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """Ce fichier est le coeur battant du systeme d'indexation. Il est concu pour etre execute dans un processus separe, permettant une scalabilite horizontale (on peut lancer plusieurs workers sur differentes machines).

- Gestion de la Queue : Utilise 'BullMQ' avec Redis. Il ecoute les jobs sur la queue 'ingestion-queue'.
- Flux d'Execution Detaillee :
    1. Extraction de l'URL : Parse l'URL GitHub pour extraire l'owner et le nom du depot.
    2. Telechargement ZIP : Appelle GitHubService.downloadRepo.
    3. Traitement ZIP (AdmZip) : Lit le ZIP entierement en memoire. Pour chaque entree (entry) :
        - Verifie si c'est un fichier de code via GitHubService.isCodeFile.
        - Insere/Met a jour le fichier dans PostgreSQL via 'postgres'.
        - Genere les chunks via CodeChunker.
        - Envoie les chunks au VectorStore pour indexation IA.
    4. Mise a jour du progres : Appelle job.updateProgress() apres chaque fichier traite. Cela permet au frontend d'afficher une barre de progression fluide.
- Resilience : Entoure de blocs try/catch pour s'assurer qu'une erreur sur un fichier ne bloque pas l'ingestion totale du depot.""")

    # --- API ROUTES ANALYSIS ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 18)
    pdf.cell(0, 15, '4. Analyse des Routes API (src/app/api)', 0, 1, 'L')

    # Ingest Route
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '4.1. repo/ingest/route.ts : L\'initiateur de job', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """C'est le point d'entree de l'ingestion.
- Securite : Appelle 'getServerSession' pour verifier que l'utilisateur est authentifie via GitHub.
- Queueing : Cree un objet 'Queue' BullMQ et y ajoute un job 'ingest-repo'. 
- Warning System : Verifie si des workers sont actifs (getWorkers). S'il n'y a pas de worker, il log un avertissement, evitant ainsi que l'utilisateur ne reste bloque sans explication sur une progression a 0%.""")

    # Status Route
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '4.2. repo/status/route.ts : Le moniteur de progression', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """Cette route est interrogee en boucle (polling) par le frontend.
- Logique : Recoit un 'jobId', recupere l'objet job depuis Redis via 'ingestionQueue.getJob(jobId)'.
- Etats Retournes : 'waiting', 'active', 'completed', 'failed'. Si 'completed', elle retourne aussi le 'repoId' final pour permettre la redirection.""")

    # Query Route
    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '4.3. query/route.ts : Le canal de communication IA', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """Utilise les capacites de streaming de Next.js.
- Dependance : Importe 'QueryEngine' du dossier 'server/services'.
- SDK AI (Vercel) : Utilise 'OpenAIStream' et 'StreamingTextResponse' pour encapsuler le flux d'OpenAI et le renvoyer proprement au client React.""")

    # --- FRONTEND PAGES ANALYSIS ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 18)
    pdf.cell(0, 15, '5. Analyse du Frontend (src/app)', 0, 1, 'L')

    # Chat Page Deep Dive
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '5.1. chat/[repoId]/[chatId]/page.tsx : L\'interface neurale', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """C'est le fichier frontend le plus riche en logique (state management, IA hooks, persistence).

- Hooks React :
    - useChat (ai/react) : Gere l'etat des messages, l'envoi, et le streaming automatique. C'est lui qui communique avec '/api/query'.
    - useEffect (Persistence) : Sauvegarde chaque message dans le 'localStorage' sous la clef 'hubsage_msgs_{chatId}'. Cela permet a l'utilisateur de rafraichir la page sans perdre sa discussion.
    - useEffect (Auto-Title) : Si la discussion a 2 messages (User + AI), il appelle '/api/chat/title' pour renommer la discussion automatiquement dans l'historique.
- Rendu Markdown : Utilise 'ReactMarkdown' avec 'remark-gfm'.
- Coloration Syntaxique : 'Prism' est configure avec le style 'vscDarkPlus' pour offrir une experience de lecture de code identique a VS Code.
- Citations Interactives : Une logique personnalisee parse le texte de la reponse. Si elle trouve [1], elle cree un lien vers l'URL GitHub exacte en utilisant les metadonnees des sources.""")

    # --- DATA SCHEMA ANALYSIS ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 18)
    pdf.cell(0, 15, '6. Analyse du Schema (schema.sql)', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """Le schema SQL a ete optimise pour les performances de lecture (RAG).

- Extension 'vector' : Activee explicitement.
- Table 'chunks' :
    - embedding vector(1536) : Taille fixe correspondant au modele OpenAI.
    - INDEX HNSW : Contrairement a un index IVFFlat, HNSW offre un meilleur compromis entre vitesse de recherche et precision de rappel (recall).
- Table 'files' : Inclut une contrainte d'unicite 'UNIQUE(repo_id, path)' pour eviter les doublons lors des re-indexations.
- Tables d'Authentification : Le schema inclut les tables standards demandees par Auth.js (NextAuth) pour PostgreSQL, assurant une compatibilite native pour la gestion des sessions.""")

    # --- INTERACTION MAP ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 18)
    pdf.cell(0, 15, '7. Cartographie des Interactions Inter-Fichiers', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    interaction_text = """Voici comment les fichiers collaborent lors d'une session type :

1. L'Ingestion :
   Home.tsx -> POST /api/repo/ingest -> Redis (Job)
   Redis (Job) -> ingestion-worker.ts
   ingestion-worker.ts -> github.ts (Telechargement ZIP)
   ingestion-worker.ts -> chunker.ts (Decoupage)
   ingestion-worker.ts -> vector-store.ts (Indexation Postgres)

2. Le Chat :
   page.tsx (Chat) -> useChat() -> POST /api/query
   /api/query/route.ts -> query-engine.ts
   query-engine.ts -> vector-store.ts (similaritySearch)
   vector-store.ts -> PostgreSQL (Vector Search)
   query-engine.ts -> OpenAI (Completion)
   /api/query/route.ts -> StreamingTextResponse -> Frontend

3. L'Authentification :
   layout.tsx (Providers) -> auth.ts (Config)
   auth.ts -> PostgreSQL (Users/Sessions)
   github.ts (octokit) -> auth.ts (Recuperation du Token OAuth)"""
    pdf.multi_cell(0, 8, interaction_text)

    # --- PERFORMANCE & SECURITY ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 18)
    pdf.cell(0, 15, '8. Securite et Optimisations de Bas Niveau', 0, 1, 'L')
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '8.1. Gestion de la Memoire dans le Worker', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """Dans ingestion-worker.ts, nous utilisons AdmZip sur un Buffer binaire. Pour des depots extremement larges (plusieurs Go), cela pourrait saturer la RAM. Une optimisation future serait d'utiliser un 'Stream' ZIP pour traiter les fichiers un par un sans tout charger en memoire.""")

    pdf.ln(5)
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, '8.2. Rate Limiting IA', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """Le VectorStore effectue des appels batch (openai.embeddings.create). Cela permet de rester sous les limites de requetes par minute (RPM) d'OpenAI tout en traitant un volume eleve de tokens par minute (TPM).""")

    # --- CONCLUSION ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 18)
    pdf.cell(0, 15, '9. Conclusion de l\'Audit', 0, 1, 'L')
    pdf.set_font('Helvetica', '', 11)
    pdf.multi_cell(0, 8, """HubSage repose sur une architecture moderne, modulaire et hautement performante. La separation claire entre les services de donnees (VectorStore), les services de communication (GitHubService) et les moteurs d'IA (QueryEngine) permet une maintenance aisee. Chaque fichier a une responsabilite unique (Single Responsibility Principle), facilitant les tests unitaires et l'integration de nouveaux modeles d'IA a l'avenir.

Ce document constitue la reference ultime pour comprendre le fonctionnement interne de HubSage v1.1.0.""")

    # --- APPENDICES ---
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, 'Annexes : Liste de fichiers audites sans exception', 0, 1, 'L')
    pdf.ln(5)
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 6, """- src/app/api/auth/[...nextauth]/route.ts
- src/app/api/chat/title/route.ts
- src/app/api/query/route.ts
- src/app/api/repo/ingest/route.ts
- src/app/api/repo/status/route.ts
- src/app/chat/[repoId]/page.tsx
- src/app/chat/[repoId]/[chatId]/page.tsx
- src/app/chat/pending/page.tsx
- src/server/services/chunker.ts
- src/server/services/github.ts
- src/server/services/query-engine.ts
- src/server/services/vector-store.ts
- src/server/workers/ingestion-worker.ts
- src/lib/auth.ts
- schema.sql
- package.json
- tsconfig.json
- vitest.config.ts
- playwright.config.ts""")

    pdf.output('HubSage_DEEP_Audit_Documentation.pdf')
    print("PDF Deep Audit genere avec succes : HubSage_DEEP_Audit_Documentation.pdf")

if __name__ == '__main__':
    generate_deep_doc()
