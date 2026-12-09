# Contributing to Solaris AI Ecosystem

Welcome to the Solaris developer fleet! We are excited to have you contribute to our parallel-thinking orchestrators. Please follow these guidelines to keep code quality elegant and performance hyper-optimized.

## Development Setup

1. **Clone and Install**:
   ```bash
   npm install
   ```

2. **Boot Dev Server**:
   ```bash
   npm run dev
   ```

3. **Verify Styles**:
   We use Tailwind CSS utility classes directly. Ensure no raw inline styles are committed.

## Pull Request Guidelines

- Ensure `npm run lint` passes with zero typescript compile warnings.
- Run unit and integration diagnostics to confirm compatibility.
- Document any new Express API endpoints in `openapi.yaml`.
- Update the `CHANGELOG.md` following semantic versioning standards.

## Code of Conduct

- Be collaborative, humble, and focus on delivering beautiful, high-performance interfaces.
- Protect secrets—never check API credentials or private keys into source control.
