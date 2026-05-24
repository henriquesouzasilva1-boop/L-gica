export const formatStatus = (status: string | undefined) => {
  switch (status) {
    case "em_estoque": return "Em Estoque";
    case "em_transferencia": return "Em Transferência";
    case "recebido": return "Recebido";
    case "aguardando": return "Aguardando";
    default: return status || "";
  }
};

export const formatMovimentoType = (type: string | undefined) => {
  switch (type) {
    case "entrada": return "Entrada";
    case "transferencia": return "Transferência";
    case "recebimento": return "Recebimento";
    default: return type || "";
  }
};

export const formatRole = (role: string | undefined) => {
  switch (role) {
    case "admin": return "Administrador";
    case "operator": return "Operador";
    default: return role || "";
  }
};

export const formatDate = (dateString: string | undefined) => {
  if (!dateString) return "";
  try {
    return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(dateString));
  } catch (e) {
    return dateString;
  }
};
