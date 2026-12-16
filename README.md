# nxtcm-components

Shared React components for Red Hat Advanced Cluster Management (ACM) and OpenShift Cluster Manager (OCM) console UIs, built on [PatternFly 6](https://www.patternfly.org/).

The components are published as separate npm packages. They are presentational and never make HTTP calls: **your application owns all data fetching and API communication**, passes the results to the components through props, and handles callbacks such as form submission.

## Packages

| Package | Purpose | Documentation |
| --- | --- | --- |
| [`@redhat-cloud-services/nxtcm-dashboard`](https://www.npmjs.com/package/@redhat-cloud-services/nxtcm-dashboard) | Dashboard widget cards (cluster counts, advisor, CVEs, costs, subscriptions, …) for ACM and OCM console home views | [Package README](packages/nxtcm-dashboard/README.md) |
| [`@redhat-cloud-services/nxtcm-rosa-hcp-wizard`](https://www.npmjs.com/package/@redhat-cloud-services/nxtcm-rosa-hcp-wizard) | Multi-step wizard for creating ROSA HCP (Red Hat OpenShift Service on AWS, Hosted Control Plane) clusters | [Package README](packages/nxtcm-rosa-hcp-wizard/README.md) |

See each package README for usage examples, peer dependencies, CSS, and required host-app setup.

### Prerequisites

- Node.js 24.15+ (see `engines.node` in [`package.json`](package.json))

### Installation

```bash
# dashboard widgets
npm install @redhat-cloud-services/nxtcm-dashboard

# ROSA HCP cluster creation wizard
npm install @redhat-cloud-services/nxtcm-rosa-hcp-wizard
```

Both packages support **React 18 and 19** and use **PatternFly 6**. Use the package READMEs above for peer dependencies, stylesheet imports, and host setup. The wizard also requires Monaco workers and a YAML resource generator.

## Documentation

View our live component documentation and examples at:

| Path | Content |
| --- | --- |
| **https://redhatinsights.github.io/nxtcm-components/** | Release Storybook — built from the latest package release tag |
| **https://redhatinsights.github.io/nxtcm-components/next/** | Preview documentation — latest `main` branch (unreleased changes) |

Both packages are shown from the same release commit, so the package that wasn't released may show changes not yet published to npm. See the [publishing runbook](docs/publishing.md#storybook-deployment) for deployment details.

## Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines, setup, testing, and the pull request workflow.

## Support

For questions, issues, or contributions:

- **Issues**: [GitHub Issues](https://github.com/RedHatInsights/nxtcm-components/issues)
- **Pull Requests**: [GitHub PRs](https://github.com/RedHatInsights/nxtcm-components/pulls)
- **Review Process**: See [REVIEW_PROCESS.md](.github/REVIEW_PROCESS.md)

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## Related Projects

- [Advanced Cluster Management (ACM)](https://www.redhat.com/en/technologies/management/advanced-cluster-management)
- [OpenShift Cluster Manager (OCM)](https://console.redhat.com/openshift)
- [PatternFly](https://www.patternfly.org/)
