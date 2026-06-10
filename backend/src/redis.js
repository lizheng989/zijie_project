const redis = require('redis');

let client = null;

async function getClient() {
  if (client && client.isOpen) return client;
  client = redis.createClient({
    socket: { host: 'localhost', port: 6379 }
  });
  client.on('error', () => {});
  await client.connect();
  return client;
}

async function tryLock(key, ttlSeconds = 2) {
  const c = await getClient();
  const result = await c.set(key, '1', { NX: true, EX: ttlSeconds });
  return result === 'OK';
}

const BID_LUA = `
local priceKey   = KEYS[1]
local endTimeKey = KEYS[2]
local statusKey  = KEYS[3]

local amount     = tonumber(ARGV[1])
local increment  = tonumber(ARGV[2])
local ceiling    = tonumber(ARGV[3])
local delaySec   = tonumber(ARGV[4])
local threshold  = tonumber(ARGV[5])
local serverNow  = tonumber(ARGV[6])

local status = redis.call('GET', statusKey)
if status ~= 'ongoing' then
  return {0, 'AUCTION_NOT_ACTIVE', status or 'unknown'}
end

local currentPrice = tonumber(redis.call('GET', priceKey) or '0')
local endTime      = tonumber(redis.call('GET', endTimeKey) or '0')

if endTime <= 0 or serverNow >= endTime then
  return {0, 'AUCTION_ENDED', tostring(currentPrice)}
end

local minBid = currentPrice + increment
if amount < minBid then
  return {0, 'BELOW_MINIMUM', tostring(minBid)}
end

if ceiling > 0 and amount > ceiling then
  return {0, 'ABOVE_CEILING', tostring(ceiling)}
end

redis.call('SET', priceKey, tostring(amount))

if ceiling > 0 and amount >= ceiling then
  redis.call('SET', endTimeKey, tostring(serverNow))
  redis.call('SET', statusKey, 'ended')
  return {1, 'CEILING_DEAL', tostring(amount), tostring(serverNow)}
end

local remaining = endTime - serverNow
local newEndTime = endTime
local delayed = 0

if remaining < threshold * 1000 and remaining > 0 then
  newEndTime = endTime + delaySec * 1000
  redis.call('SET', endTimeKey, tostring(newEndTime))
  delayed = 1
end

return {1, 'SUCCESS', tostring(amount), tostring(newEndTime), tostring(delayed)}
`;

async function atomicBid(productId, amount, increment, ceiling, serverNow) {
  const c = await getClient();
  const keys = [
    'auction:' + productId + ':price',
    'auction:' + productId + ':endTime',
    'auction:' + productId + ':status'
  ];
  const args = [
    String(amount),
    String(increment),
    String(ceiling || 0),
    '15',
    '20',
    String(serverNow)
  ];
  const result = await c.eval(BID_LUA, { keys, arguments: args });
  return {
    success: Number(result[0]) === 1,
    code: String(result[1]),
    price: Number(result[2]) || 0,
    endTime: Number(result[3]) || 0,
    delayed: Number(result[4]) === 1
  };
}

async function warmupAuction(productId, data) {
  const c = await getClient();
  const multi = c.multi();
  multi.set('auction:' + productId + ':price',    String(data.currentPrice || 0));
  multi.set('auction:' + productId + ':endTime',  String(data.endTime || 0));
  multi.set('auction:' + productId + ':status',   data.status || 'pending');
  await multi.exec();
}

async function endAuctionCache(productId) {
  const c = await getClient();
  const multi = c.multi();
  multi.set('auction:' + productId + ':status', 'ended');
  multi.set('auction:' + productId + ':endTime', String(Date.now()));
  await multi.exec();
}

async function cancelAuctionCache(productId) {
  const c = await getClient();
  const multi = c.multi();
  multi.set('auction:' + productId + ':status', 'cancelled');
  multi.set('auction:' + productId + ':endTime', String(Date.now()));
  await multi.exec();
}

module.exports = { getClient, tryLock, atomicBid, warmupAuction, endAuctionCache, cancelAuctionCache };
