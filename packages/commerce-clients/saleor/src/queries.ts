/**
 * GraphQL documents for the Saleor 3.23 API. Only non-deprecated fields (assignedAttributes, productVariants, media).
 * Prices are read from `pricing` (channel-scoped, includes catalogue promotions); stock from `quantityAvailable`.
 */

export const F_ASSIGNED_ATTRIBUTES = /* GraphQL */ `
  fragment AssignedAttrs on AssignedAttribute {
    attribute { slug name inputType }
    ... on AssignedSingleChoiceAttribute { choice: value { name slug } }
    ... on AssignedMultiChoiceAttribute { choices: value(limit: 12) { name slug } }
    ... on AssignedSwatchAttribute { swatch: value { name slug hexColor } }
    ... on AssignedNumericAttribute { numeric: value }
    ... on AssignedBooleanAttribute { flag: value }
    ... on AssignedPlainTextAttribute { text: value }
  }
`;

const MONEY = "gross { amount currency }";

export const F_PRODUCT_CARD = /* GraphQL */ `
  fragment ProductCard on Product {
    id
    slug
    name
    created
    media(sortBy: { field: ID, direction: ASC }) { alt type url(size: 640, format: WEBP) }
    pricing {
      onSale
      priceRange { start { ${MONEY} } }
      priceRangeUndiscounted { start { ${MONEY} } }
    }
    metafield(key: "badges")
    productVariants(first: 6) {
      edges { node { id quantityAvailable assignedAttributes(limit: 2) { ...AssignedAttrs } } }
    }
    assignedAttributes(limit: 8) { ...AssignedAttrs }
  }
  ${F_ASSIGNED_ATTRIBUTES}
`;

export const Q_CATEGORIES = /* GraphQL */ `
  query Categories($channel: String!) {
    categories(first: 50, level: 0) {
      edges {
        node {
          id slug name description seoDescription
          backgroundImage(size: 800, format: WEBP) { url alt }
          products(first: 1, channel: $channel) { totalCount }
        }
      }
    }
  }
`;

export const Q_PRODUCTS = /* GraphQL */ `
  query Products($channel: String!, $first: Int!, $where: ProductWhereInput, $search: String, $sortBy: ProductOrder) {
    products(first: $first, channel: $channel, where: $where, search: $search, sortBy: $sortBy) {
      totalCount
      edges { node { ...ProductCard } }
    }
  }
  ${F_PRODUCT_CARD}
`;

/** Base set for in-memory facet counting: only what facets need. */
export const Q_FACET_BASE = /* GraphQL */ `
  query FacetBase($channel: String!, $where: ProductWhereInput, $search: String) {
    products(first: 100, channel: $channel, where: $where, search: $search) {
      totalCount
      edges {
        node {
          id
          assignedAttributes(limit: 8) { ...AssignedAttrs }
          productVariants(first: 6) {
            edges { node { quantityAvailable assignedAttributes(limit: 2) { ...AssignedAttrs } } }
          }
        }
      }
    }
  }
  ${F_ASSIGNED_ATTRIBUTES}
`;

export const Q_FACET_ATTRIBUTES = /* GraphQL */ `
  query FacetAttributes($slugs: [String!]) {
    attributes(first: 20, where: { slug: { oneOf: $slugs } }) {
      edges {
        node {
          slug name inputType
          choices(first: 100) { edges { node { slug name value } } }
        }
      }
    }
  }
`;

export const Q_PRODUCT = /* GraphQL */ `
  query Product($slug: String!, $channel: String!) {
    product(slug: $slug, channel: $channel) {
      id slug name description seoDescription
      category { id slug }
      metafield(key: "badges")
      summary: metafield(key: "summary")
      specs: metafield(key: "specs")
      media(sortBy: { field: ID, direction: ASC }) { alt type url(size: 1200, format: WEBP) }
      pricing {
        onSale
        priceRange { start { ${MONEY} } }
        priceRangeUndiscounted { start { ${MONEY} } }
      }
      assignedAttributes(limit: 10) { ...AssignedAttrs }
      productVariants(first: 50) {
        edges {
          node {
            id sku name
            quantityAvailable
            assignedAttributes(limit: 10) { ...AssignedAttrs }
            pricing { onSale price { ${MONEY} } priceUndiscounted { ${MONEY} } }
          }
        }
      }
    }
  }
  ${F_ASSIGNED_ATTRIBUTES}
`;

export const Q_PAGE = /* GraphQL */ `
  query Page($slug: String!) { page(slug: $slug) { slug title content } }
`;

// ---------------------------------------------------------------- checkout (cart)

export const F_CHECKOUT = /* GraphQL */ `
  fragment CheckoutFields on Checkout {
    id
    email
    quantity
    isShippingRequired
    voucherCode
    discount { amount currency }
    subtotalPrice { ${MONEY} }
    shippingPrice { ${MONEY} }
    totalPrice { ${MONEY} }
    totalBalance { amount currency }
    chargeStatus
    authorizeStatus
    shippingAddress { firstName lastName streetAddress1 streetAddress2 city postalCode countryArea phone country { code } }
    deliveryMethod { ... on ShippingMethod { id name } }
    lines {
      id
      quantity
      unitPrice { ${MONEY} }
      undiscountedUnitPrice { amount currency }
      totalPrice { ${MONEY} }
      variant {
        id name sku
        assignedAttributes(limit: 10) { ...AssignedAttrs }
        product { id slug name thumbnail(size: 256, format: WEBP) { url alt } }
      }
    }
  }
  ${F_ASSIGNED_ATTRIBUTES}
`;

const CHECKOUT_ERRORS = "errors { field message code variants }";

export const Q_CHECKOUT = /* GraphQL */ `
  query Checkout($id: ID!) { checkout(id: $id) { ...CheckoutFields } }
  ${F_CHECKOUT}
`;

export const M_CHECKOUT_CREATE = /* GraphQL */ `
  mutation CheckoutCreate($channel: String!, $lines: [CheckoutLineInput!]!) {
    checkoutCreate(input: { channel: $channel, lines: $lines, languageCode: EN_US }) { checkout { ...CheckoutFields } ${CHECKOUT_ERRORS} }
  }
  ${F_CHECKOUT}
`;

export const M_LINES_ADD = /* GraphQL */ `
  mutation LinesAdd($id: ID!, $lines: [CheckoutLineInput!]!) {
    checkoutLinesAdd(id: $id, lines: $lines) { checkout { ...CheckoutFields } ${CHECKOUT_ERRORS} }
  }
  ${F_CHECKOUT}
`;

export const M_LINES_UPDATE = /* GraphQL */ `
  mutation LinesUpdate($id: ID!, $lines: [CheckoutLineUpdateInput!]!) {
    checkoutLinesUpdate(id: $id, lines: $lines) { checkout { ...CheckoutFields } ${CHECKOUT_ERRORS} }
  }
  ${F_CHECKOUT}
`;

export const M_LINES_DELETE = /* GraphQL */ `
  mutation LinesDelete($id: ID!, $linesIds: [ID!]!) {
    checkoutLinesDelete(id: $id, linesIds: $linesIds) { checkout { ...CheckoutFields } ${CHECKOUT_ERRORS} }
  }
  ${F_CHECKOUT}
`;

export const M_PROMO_CODE = /* GraphQL */ `
  mutation PromoCode($id: ID!, $code: String!) {
    checkoutAddPromoCode(id: $id, promoCode: $code) { checkout { ...CheckoutFields } ${CHECKOUT_ERRORS} }
  }
  ${F_CHECKOUT}
`;

export const M_EMAIL_UPDATE = /* GraphQL */ `
  mutation EmailUpdate($id: ID!, $email: String!) {
    checkoutEmailUpdate(id: $id, email: $email) { checkout { id } ${CHECKOUT_ERRORS} }
  }
`;

export const M_ADDRESS_UPDATE = /* GraphQL */ `
  mutation AddressUpdate($id: ID!, $address: AddressInput!) {
    checkoutShippingAddressUpdate(id: $id, shippingAddress: $address) { checkout { id } ${CHECKOUT_ERRORS} }
    checkoutBillingAddressUpdate(id: $id, billingAddress: $address) { checkout { id } ${CHECKOUT_ERRORS} }
  }
`;

export const Q_SHIPPING_METHODS = /* GraphQL */ `
  query ShippingMethods($id: ID!) {
    checkout(id: $id) {
      id
      shippingAddress { country { code } }
      shippingMethods { id name active message minimumDeliveryDays maximumDeliveryDays price { amount currency } }
    }
  }
`;

export const M_DELIVERY_METHOD = /* GraphQL */ `
  mutation DeliveryMethod($id: ID!, $methodId: ID!) {
    checkoutDeliveryMethodUpdate(id: $id, deliveryMethodId: $methodId) { checkout { id } errors { field message code } }
  }
`;

export const Q_PAYMENT_GATEWAYS = /* GraphQL */ `
  query PaymentGateways($id: ID!) { checkout(id: $id) { id availablePaymentGateways { id name currencies } } }
`;

export const M_TRANSACTION_INITIALIZE = /* GraphQL */ `
  mutation TransactionInitialize($id: ID!, $gatewayId: String!, $data: JSON, $idempotencyKey: String) {
    transactionInitialize(id: $id, paymentGateway: { id: $gatewayId, data: $data }, idempotencyKey: $idempotencyKey) {
      transaction { id }
      transactionEvent { type message pspReference }
      data
      errors { field message code }
    }
  }
`;

export const M_TRANSACTION_PROCESS = /* GraphQL */ `
  mutation TransactionProcess($id: ID!, $data: JSON) {
    transactionProcess(id: $id, data: $data) {
      transaction { id chargedAmount { amount } authorizedAmount { amount } }
      transactionEvent { type message pspReference }
      data
      errors { field message code }
    }
  }
`;

export const M_CHECKOUT_COMPLETE = /* GraphQL */ `
  mutation CheckoutComplete($id: ID!) {
    checkoutComplete(id: $id) {
      order { id number token status chargeStatus total { gross { amount currency } } userEmail }
      confirmationNeeded
      confirmationData
      errors { field message code }
    }
  }
`;

export const M_GATEWAY_INITIALIZE = /* GraphQL */ `
  mutation GatewayInitialize($id: ID!, $gatewayId: String!) {
    paymentGatewayInitialize(id: $id, paymentGateways: [{ id: $gatewayId }]) {
      gatewayConfigs { id data errors { field message code } }
      errors { field message code }
    }
  }
`;

export const M_UPDATE_METADATA = /* GraphQL */ `
  mutation UpdateMetadata($id: ID!, $input: [MetadataInput!]!) {
    updateMetadata(id: $id, input: $input) { errors { field message code } }
  }
`;
