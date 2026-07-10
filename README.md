# IS Knowledge Search

A web application for searching and exploring extracted knowledge from Information Systems textbook.

## Live Demo

https://facingshootingstar.github.io/is-knowledge-search

## Overview

This application demonstrates the practical use of the verbatim-grounded knowledge ontology extracted from *Information Systems: A Global Text* by Watson et al.

## Features

- **Fuzzy Search**: Search across 1,110 knowledge items using Fuse.js
- **Type Filtering**: Filter by knowledge type (Concept, Rule, Method, Problem, Function, Application Problem, Relation)
- **Chapter Filtering**: Filter by textbook chapter (1-15)
- **Verbatim Grounding**: Each result includes source citation with chapter and section references
- **Interactive Cards**: Click any result to view full details in a modal

## Knowledge Types

| Type | Count | Description |
|------|-------|-------------|
| Concept | 630 | Definitions and conceptual knowledge |
| Rule | 216 | Rules, principles, and guidelines |
| Method | 183 | Procedures and methodologies |
| Problem | 44 | Problem definitions |
| Function | 22 | Functional descriptions |
| Application Problem | 10 | Real-world application problems |
| Relation | 5 | Relationships between concepts |

## Technology Stack

- HTML5 + CSS3
- Bootstrap 5.3
- Fuse.js (fuzzy search)
- JSON data storage
- GitHub Pages (deployment)

## Development

To run locally, you'll need a local server (for JSON loading due to CORS):

```bash
# Using Python 3
python -m http.server 8000

# Or using Node.js
npx serve
```

Then open http://localhost:8000 in your browser.

## Data Source

- **Textbook**: Watson, *Information Systems: A Global Text*
- **Extraction Method**: Verbatim-grounded five-step pipeline
- **Inter-rater Agreement**: Cohen's κ = 0.84

## Deployment to GitHub Pages

1. Create a new GitHub repository
2. Push all files from this folder to the repository
3. Go to Settings > Pages
4. Select "main" branch and "/ (root)" folder
5. Save - your site will be live at `https://facingshootingstar.github.io/is-knowledge-search`

## Citation

If you use this knowledge base or the demonstration in your research, please cite:

```bibtex
@article{is-knowledge-extraction,
  title={Ontology-based Knowledge Acquisition and Construction for Information Systems Education},
  author={Nguyen, Thanh Dien and Nguyen, Le Ky Thu and Nguyen, Van Trong Hieu and Nguyen, Van Minh Tam and Nguyen, Ngoc Anh},
  journal={FPT University Research},
  year={2026}
}
```

## License

MIT License
