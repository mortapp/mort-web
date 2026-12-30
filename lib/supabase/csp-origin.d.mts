export function getProductionSupabaseOrigin(): string
export function resolveDeploymentEnvironment(explicitEnvironment: string | undefined): string
export function getSupabaseOrigin(configuredUrl: string | undefined, deploymentEnvironment: string | undefined): string
export function getCspSupabaseOrigin(configuredUrl: string | undefined, deploymentEnvironment: string | undefined): string | null
export function assertSupabaseEnvironment(configuredUrl: string | undefined, deploymentEnvironment: string | undefined): string
