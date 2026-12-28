export class PerfilSaida {
  id!: string;
  /** @example "Marina Duarte" */
  name!: string;
  /** @example "marina@exemplo.com" */
  email!: string;
  /** @example "5583988120417" */
  whatsappNumber!: string | null;
  atendeFeriado!: boolean;
  createdAt!: Date;
}
