export type CompanyAuthorizationContext = {
  companyId: string;
  permissionKey: string;
};

export type CompanyAuthorizedRequest = {
  companyAuthorization?: CompanyAuthorizationContext;
};
