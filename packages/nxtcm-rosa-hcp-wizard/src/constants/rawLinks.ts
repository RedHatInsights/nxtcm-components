const redHatDocsBaseUrl = 'https://docs.redhat.com/en/documentation';
const redHatBaseUrl = 'https://access.redhat.com/';
const redHatSecurityBaseUrl = `${redHatBaseUrl}security/`;

export const securityLinks = {
  SECURITY_CLASSIFICATION_CRITICAL: `${redHatSecurityBaseUrl}updates/classification#critical`,
};

export const awsLinks = {
  AWS_CLI_GETTING_STARTED_MANUAL:
    'https://docs.aws.amazon.com/rosa/latest/userguide/getting-started-hcp.html',
  AWS_CONSOLE_ROSA_HOME: 'https://console.aws.amazon.com/rosa/home',
  AWS_DATA_PROTECTION: 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/data-protection.html',
  AWS_REGIONS:
    'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-regions-availability-zones.html',
  AWS_CONSOLE_SECURITY_GROUPS: 'https://console.aws.amazon.com/ec2/home#SecurityGroups',
};

export const getDocsLinks = () => {
  // Red Hat publishes these ROSA topics under current for every cluster version.
  const redHatRosaDocsBaseUrl = `${redHatDocsBaseUrl}/red_hat_openshift_service_on_aws/current`;

  return {
    IAM_RESOURCES: `${redHatRosaDocsBaseUrl}/discover-rosa_explore_sts_resources_for_iam_clusters`,
    CONFIGURE_PRIVATE_CONNECTIONS: `${redHatRosaDocsBaseUrl}/configure-configure_private_connections_for_a_private_cluster`,
    ROSA_AWS_ACCOUNT_ASSOCIATION: `${redHatRosaDocsBaseUrl}/troubleshoot-rosa_sts_aws_requirements_creating_association`,
    ROSA_SERVICE_ETCD_ENCRYPTION: `${redHatRosaDocsBaseUrl}/discover-rosa_review_the_service_definition#rosa-sdpolicy-security__rosa-sdpolicy-etcd-encryption`,
    CIDR_RANGE_DEFINITIONS_ROSA: `${redHatRosaDocsBaseUrl}/plan-plan_network_capacity_and_placement_intro`,
    CIDR_MACHINE: `${redHatRosaDocsBaseUrl}/plan-machine_cidr_description`,
    CIDR_SERVICE: `${redHatRosaDocsBaseUrl}/plan-service_cidr_description`,
    CIDR_POD: `${redHatRosaDocsBaseUrl}/plan-pod_cidr_description`,
    CIDR_HOST_PREFIX: `${redHatRosaDocsBaseUrl}/plan-host_prefix_description`,
    CONFIGURE_PROXY_URL: `${redHatRosaDocsBaseUrl}/networking-configure_a_cluster_wide_proxy_intro`,
    ROSA_Z_STREAM: `${redHatRosaDocsBaseUrl}/discover-rosa_update_life_cycle#patch-versions`,
    ROSA_LIFE_CYCLE: `${redHatRosaDocsBaseUrl}/discover-rosa_update_life_cycle#life-cycle-overview`,
    ROSA_CLUSTER_AUTOSCALING: `${redHatRosaDocsBaseUrl}/optimize-understand_cluster_autoscaling_intro`,
    ROSA_WORKER_NODE_COUNT: `${redHatRosaDocsBaseUrl}/discover-rosa_review_the_service_definition#rosa-sdpolicy-instance-types`,
    ROSA_INSTANCE_TYPES: `${redHatRosaDocsBaseUrl}/discover-rosa_review_supported_instance_types`,
    ROSA_SHARED_VPC: `${redHatRosaDocsBaseUrl}/install-create_a_shared_virtual_private_cloud`,
    ROSA_ROLES_LEARN_MORE: `${redHatRosaDocsBaseUrl}/discover-rosa_explore_sts_resources_for_iam_clusters`,
    ROSA_OIDC_LEARN_MORE: `${redHatRosaDocsBaseUrl}/discover-rosa_explore_sts_resources_for_iam_clusters#rosa-sts-oidc-requirements-for-operators`,
    ROSA_SECURITY_GROUPS: `${redHatRosaDocsBaseUrl}/administer-rosa_creating_a_machine_pool_ocm`,
  };
};

export const docsLinks = getDocsLinks();
